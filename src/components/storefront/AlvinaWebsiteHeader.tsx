import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PullCord } from 'pullcord';
import 'pullcord/pullcord.css';
import {
  ArrowLeft,
  BatteryCharging,
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  Heart,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import type { BeautyParlourHeaderConfig } from '../../types';
import { ALVINA_BRAND_LOGO } from '../../constants/brand';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import {
  AlvinaProduct,
  buildWhatsappLink,
  CIRCULAR_CATEGORIES,
  DRESS_SUBCATEGORIES,
  formatTaka,
  getLocalizedOffer,
  getLocalizedProduct,
  InfoSectionKey,
  OfferBanner,
  resolveProductDiscount,
  SKINCARE_SUBCATEGORIES,
} from './alvinaWebsiteData';

interface AlvinaWebsiteHeaderProps {
  activeSection?: 'all' | 'dress' | 'skincare' | 'beauty_parlour';
  onSelectSection?: (section: 'dress' | 'skincare' | 'beauty_parlour') => void;
  onSelectCategoryFilter?: (division: 'dress' | 'skincare' | 'beauty_parlour', categoryId?: string) => void;
  beautyHeaderConfig?: BeautyParlourHeaderConfig;
  onOpenCart: () => void;
  onOpenAccount: (tab?: string) => void;
  onOpenWishlist: () => void;
  onOpenNotifications: () => void;
  onSelectProduct: (product: AlvinaProduct) => void;
  onSelectOffer: (offer: OfferBanner) => void;
  onOpenInfo: (section: InfoSectionKey) => void;
  onResetHome: () => void;
  onCloseAdminPreview?: () => void;
}

export const AlvinaWebsiteHeader: React.FC<AlvinaWebsiteHeaderProps> = ({
  activeSection = 'all',
  onSelectSection,
  onSelectCategoryFilter,
  beautyHeaderConfig,
  onOpenCart,
  onOpenAccount,
  onOpenWishlist,
  onOpenNotifications,
  onSelectProduct,
  onSelectOffer,
  onOpenInfo,
  onResetHome,
  onCloseAdminPreview,
}) => {
  const {
    language,
    toggleLanguage,
    darkMode,
    toggleDarkMode,
    batterySaver,
    toggleBatterySaver,
    prefersReducedMotion,
    isOnline,
    catalog,
    activeOffers,
    cartCount,
    isCartOpen,
    wishlist,
    unreadNotifCount,
    isLoggedIn,
    userProfile,
    recentSearches,
    addSearchHistory,
    syncStatus,
  } = useAlvinaWebsite();

  const isBn = language === 'bn';
  const [tickerIdx, setTickerIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [openMegaMenu, setOpenMegaMenu] = useState<'dress' | 'skincare' | 'beauty_parlour' | null>(null);
  const [mobileExpandedDiv, setMobileExpandedDiv] = useState<'dress' | 'skincare' | 'beauty_parlour' | null>(null);
  const [cartPop, setCartPop] = useState(false);
  const [cartShake, setCartShake] = useState(false);
  const [isCartHovered, setIsCartHovered] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const megaMenuWrapperRef = useRef<HTMLElement>(null);
  const megaCloseTimerRef = useRef<number | null>(null);
  const prevCartCountRef = useRef(cartCount);

  const pullCordConfig = useMemo(
    () => ({
      gravity: 1450,
      damping: 0.955,
      iterations: 22,
      stretchMax: 40,
      stretchToggle: 12,
      maxVelocity: 28,
      sleepVelocity: 0.08,
    }),
    []
  );

  const localizedOffers = useMemo(() => activeOffers.map((o) => getLocalizedOffer(o, language)), [activeOffers, language]);

  useEffect(() => {
    if (localizedOffers.length <= 1) return;
    const id = window.setInterval(() => {
      setTickerIdx((i) => (i + 1) % localizedOffers.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [localizedOffers.length]);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setCartPop(true);
      const t = window.setTimeout(() => setCartPop(false), 380);
      prevCartCountRef.current = cartCount;
      return () => window.clearTimeout(t);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  useEffect(() => {
    let popTimer: number | null = null;
    const handlePop = () => {
      setCartPop(true);
      if (popTimer) window.clearTimeout(popTimer);
      popTimer = window.setTimeout(() => setCartPop(false), 420);
    };
    window.addEventListener('alvina-cart-pop', handlePop);
    return () => {
      window.removeEventListener('alvina-cart-pop', handlePop);
      if (popTimer) window.clearTimeout(popTimer);
    };
  }, []);

  // Gentle 2-second recurring shopping bag shake while cart has items & drawer is closed
  useEffect(() => {
    const canShake =
      cartCount > 0 && !isCartOpen && !isCartHovered && !prefersReducedMotion && !batterySaver;
    if (!canShake) {
      setCartShake(false);
      return;
    }
    let burstTimer: number | null = null;
    const triggerBurst = () => {
      setCartShake(true);
      if (burstTimer) window.clearTimeout(burstTimer);
      burstTimer = window.setTimeout(() => setCartShake(false), 520);
    };
    const intervalId = window.setInterval(triggerBurst, 2000);
    return () => {
      window.clearInterval(intervalId);
      if (burstTimer) window.clearTimeout(burstTimer);
      setCartShake(false);
    };
  }, [cartCount, isCartOpen, isCartHovered, prefersReducedMotion, batterySaver]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchDropdownOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
      if (megaMenuWrapperRef.current && !megaMenuWrapperRef.current.contains(e.target as Node)) {
        setOpenMegaMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
    };
  }, []);

  const beautyCategories = useMemo(
    () => [
      { id: 'all', labelEn: 'All Beauty Services', labelBn: 'সকল বিউটি সার্ভিস' },
      { id: 'bridal', labelEn: 'Bridal Artistry', labelBn: 'ব্রাইডাল আর্টিস্ট্রি' },
      { id: 'makeup', labelEn: 'Party & Glam Makeup', labelBn: 'পার্টি ও গ্ল্যাম মেকআপ' },
      { id: 'hair-services', labelEn: 'Hair Care & Styling', labelBn: 'হেয়ার কেয়ার ও স্টাইলিং' },
      { id: 'facial-skin-treatments', labelEn: 'Facials & Skin Rituals', labelBn: 'ফেশিয়াল ও স্কিন রিট্যুয়াল' },
      { id: 'nails', labelEn: 'Nails & Extensions', labelBn: 'নেইল ও মেনিকিউর' },
      { id: 'spa-body-care', labelEn: 'Spa & Body Care', labelBn: 'স্পা ও বডি কেয়ার' },
      { id: 'henna', labelEn: 'Henna Art', labelBn: 'মেহেদি আর্ট' },
      { id: 'packages', labelEn: 'Bridal & Combo Packages', labelBn: 'প্যাকেজ ও কম্বো' },
    ],
    []
  );

  const dressThumbCards = useMemo(
    () => CIRCULAR_CATEGORIES.filter((c) => c.department === 'dress').slice(0, 4),
    []
  );
  const skincareThumbCards = useMemo(
    () => CIRCULAR_CATEGORIES.filter((c) => c.department === 'skincare').slice(0, 4),
    []
  );

  const handleChooseNavCategory = (division: 'dress' | 'skincare' | 'beauty_parlour', categoryId?: string) => {
    setOpenMegaMenu(null);
    setMobileExpandedDiv(null);
    setMoreMenuOpen(false);
    if (onSelectCategoryFilter) {
      onSelectCategoryFilter(division, categoryId);
    } else if (onSelectSection) {
      onSelectSection(division);
    }
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return catalog
      .map((p) => getLocalizedProduct(p, language))
      .filter((p) =>
        `${p.name} ${p.sku} ${p.brand} ${p.categoryLabel} ${(p.keywords || []).join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [catalog, language, searchQuery]);

  const handleChooseSearchProduct = (product: AlvinaProduct) => {
    if (searchQuery.trim()) addSearchHistory(searchQuery.trim());
    setSearchDropdownOpen(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    const base = catalog.find((c) => c.id === product.id) || product;
    onSelectProduct(base);
  };

  const currentTickerOffer = localizedOffers[tickerIdx % Math.max(1, localizedOffers.length)];
  const popularKeywords = isBn
    ? ['আনারকলি', 'মসলিন শাড়ি', 'সিরাম', 'সানস্ক্রিন', 'কুর্তি']
    : ['Anarkali', 'Muslin Sharee', 'Serum', 'Sunscreen', 'Kurti'];

  const waSupportUrl = buildWhatsappLink(
    isBn ? 'আসসালামু আলাইকুম ALVINA, আমি ড্রেস ও স্কিনকেয়ার পণ্য সম্পর্কে জানতে চাই।' : 'Hello ALVINA, I would like to ask about your dresses & skincare.'
  );

  return (
    <header className="sticky top-0 z-[60] bg-[#FAF8F4]/95 dark:bg-[#141413]/95 backdrop-blur-md border-b border-[#E6E1D8] dark:border-[#2C2926]">
      {/* Announcement Offer Ticker */}
      {currentTickerOffer && (
        <div className="relative z-20 bg-[#171717] dark:bg-[#1E1C1A] text-[#F5F2EA] text-[11px] sm:text-xs px-3 py-1.5 flex items-center justify-center gap-2 overflow-hidden">
          <div
            key={`ticker-${tickerIdx}-${currentTickerOffer.id}`}
            className="alvina-banner-slide-in flex items-center justify-center gap-2 min-w-0"
          >
            <Tag className="w-3.5 h-3.5 text-[#D8A0A8] shrink-0" />
            <button
              type="button"
              onClick={() => onSelectOffer(activeOffers[tickerIdx % activeOffers.length])}
              className="truncate hover:underline font-medium flex items-center gap-1 cursor-pointer"
            >
              <span className="truncate">{currentTickerOffer.title}</span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#D8A0A8]" />
            </button>
          </div>
          {onCloseAdminPreview && (
            <button
              type="button"
              onClick={onCloseAdminPreview}
              className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>{isBn ? 'এডমিন প্যানেল' : 'Admin ERP'}</span>
            </button>
          )}
        </div>
      )}

      {/* Main Nav Bar */}
      <div className="relative z-10 max-w-7xl mx-auto px-2 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1 sm:gap-4">
        <button
          type="button"
          onClick={onResetHome}
          className="flex items-center gap-1.5 sm:gap-2 shrink-0 text-left group"
          aria-label="ALVINA Home"
        >
          <img
            src={ALVINA_BRAND_LOGO}
            alt="ALVINA"
            className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-contain bg-white border border-[#E6E1D8] p-0.5 shrink-0"
          />
          <div>
            <span className="font-display text-base sm:text-2xl font-bold tracking-[0.06em] sm:tracking-[0.08em] text-[#171717] dark:text-[#F5F2EA] block leading-none">
              ALVINA
            </span>
            <span className="hidden sm:block text-[10px] tracking-[0.16em] uppercase opacity-60 mt-0.5">
              {beautyHeaderConfig?.enabled !== false
                ? isBn
                  ? 'ড্রেস · স্কিনকেয়ার · বিউটি পার্লার'
                  : 'Dress · Skincare · Beauty Parlour'
                : isBn
                ? 'ড্রেস ও স্কিনকেয়ার'
                : 'Dress & Skincare'}
            </span>
          </div>
        </button>

        {/* Desktop Live Search */}
        <div ref={searchRef} className="hidden md:block flex-1 max-w-md relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#171717]/50 dark:text-[#F5F2EA]/50 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  addSearchHistory(searchQuery.trim());
                }
              }}
              placeholder={isBn ? 'কুর্তি, মসলিন শাড়ি, সিরাম, SKU খুঁজুন...' : 'Search dresses, skincare, SKU...'}
              className="w-full pl-9 pr-8 py-2 text-sm bg-[#F5F2EA] dark:bg-[#1E1D1B] rounded-full border border-[#E6E1D8] dark:border-[#2C2926] focus:outline-none focus:border-[#C86D7E] dark:focus:border-[#C98A94]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 text-[#171717]/60 dark:text-[#F5F2EA]/60"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchDropdownOpen && (
            <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#FFFFFF] dark:bg-[#1A1918] border border-[#E6E1D8] dark:border-[#2C2926] shadow-xl p-3 z-50">
              {searchQuery.trim() ? (
                searchResults.length === 0 ? (
                  <p className="text-xs py-4 text-center text-[#171717]/60 dark:text-[#F5F2EA]/60">
                    {isBn ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No matching products found.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#E8E6E3] dark:divide-[#2E2C29] max-h-72 overflow-y-auto">
                    {searchResults.map((item) => {
                      const d = resolveProductDiscount(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleChooseSearchProduct(item)}
                          className="w-full flex items-center gap-3 py-2 px-1 text-left hover:bg-[#F5F2EA]/60 dark:hover:bg-[#262421] rounded-lg transition-colors"
                        >
                          <img
                            src={item.images[0]}
                            alt={item.name}
                            className="w-11 h-11 rounded-md object-cover shrink-0 bg-[#F5F2EA]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#171717] dark:text-[#F5F2EA] truncate">{item.name}</p>
                            <p className="text-xs text-[#171717]/60 dark:text-[#F5F2EA]/60 truncate">
                              {item.categoryLabel} · {item.sku}
                            </p>
                          </div>
                          <div className="text-right tabular-nums shrink-0">
                            <span className="text-sm font-semibold text-[#171717] dark:text-[#F5F2EA] block">
                              {formatTaka(d.finalPrice, language)}
                            </span>
                            {d.hasDiscount && (
                              <span className="text-[10px] line-through opacity-50 block">
                                {formatTaka(d.regularPrice, language)}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                <div>
                  {recentSearches.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs font-semibold text-[#171717]/60 dark:text-[#F5F2EA]/60 mb-1.5">
                        {isBn ? 'সাম্প্রতিক অনুসন্ধান' : 'Recent Searches'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => setSearchQuery(term)}
                            className="px-2.5 py-1 text-xs rounded-md bg-[#F5F2EA] dark:bg-[#2A2825] text-[#171717] dark:text-[#F5F2EA] hover:bg-[#E8E6E3]"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="text-xs font-semibold text-[#171717]/60 dark:text-[#F5F2EA]/60 mb-1.5">
                    {isBn ? 'জনপ্রিয় খুঁজুন' : 'Popular'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {popularKeywords.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="px-2.5 py-1 text-xs rounded-md border border-[#E8E6E3] dark:border-[#2E2C29] text-[#171717] dark:text-[#F5F2EA] hover:border-[#F43F70]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-0 sm:gap-1.5 shrink-0">
          {!isOnline && (
            <span
              title={isBn ? 'অফলাইন মোড' : 'Offline Mode'}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#C86D7E] dark:text-[#D8A0A8] mr-1"
            >
              <WifiOff className="w-3.5 h-3.5" />
              {isBn ? 'অফলাইন' : 'Offline'}
            </span>
          )}

          {/* Language Switcher */}
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={isBn ? 'Switch to English' : 'বাংলায় দেখুন'}
            title={isBn ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
            className="inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-1 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/85 dark:bg-[#1E1D1B] hover:border-[#C86D7E] dark:hover:border-[#C98A94] text-[10px] sm:text-[11px] font-bold tracking-tight transition-colors"
          >
            <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#C86D7E] dark:text-[#D8A0A8] shrink-0" />
            <span className="sm:hidden text-[#171717] dark:text-[#F5F2EA]">{language === 'en' ? 'EN' : 'বাং'}</span>
            <span className={`hidden sm:inline ${language === 'en' ? 'text-[#171717] dark:text-[#F5F2EA]' : 'opacity-50'}`}>EN</span>
            <span className="hidden sm:inline opacity-35">/</span>
            <span className={`hidden sm:inline ${language === 'bn' ? 'text-[#171717] dark:text-[#F5F2EA]' : 'opacity-50'}`}>বাংলা</span>
          </button>

          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            aria-label={isBn ? 'খুঁজুন' : 'Search'}
            className="md:hidden p-1 sm:p-1.5 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#22201E] text-[#171717] dark:text-[#F5F2EA]"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* WhatsApp */}
          <a
            href={waSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp Support"
            title="WhatsApp Support"
            className="inline-flex p-1 sm:p-2 rounded-full hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 transition-colors"
          >
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </a>

          {/* Notifications */}
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={isBn ? 'নোটিফিকেশন' : 'Notifications'}
            className="relative p-1 sm:p-2 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#22201E] text-[#171717] dark:text-[#F5F2EA]"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-0 right-0 sm:top-0.5 sm:right-0.5 min-w-[14px] h-[14px] sm:min-w-[15px] sm:h-[15px] px-0.5 sm:px-1 rounded-full bg-[#C86D7E] dark:bg-[#B87681] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifCount}
              </span>
            )}
          </button>

          {/* Wishlist */}
          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label={isBn ? 'উইশলিস্ট' : 'Wishlist'}
            className="hidden sm:inline-flex relative p-2 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#22201E] text-[#171717] dark:text-[#F5F2EA]"
          >
            <Heart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Bag */}
          <button
            type="button"
            data-alvina-cart-target="desktop"
            onClick={onOpenCart}
            onMouseEnter={() => setIsCartHovered(true)}
            onMouseLeave={() => setIsCartHovered(false)}
            onFocus={() => setIsCartHovered(true)}
            onBlur={() => setIsCartHovered(false)}
            aria-label={isBn ? 'শপিং ব্যাগ' : 'Shopping Bag'}
            className={`relative p-1 sm:p-2 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#22201E] text-[#171717] dark:text-[#F5F2EA] transition-transform duration-300 ${
              cartPop ? 'scale-110' : 'scale-100'
            }`}
          >
            <ShoppingBag className={`w-4 h-4 sm:w-5 sm:h-5 ${cartShake ? 'alvina-cart-shake' : ''}`} />
            {cartCount > 0 && (
              <span
                className={`absolute top-0 right-0 sm:top-0.5 sm:right-0.5 min-w-[14px] h-[14px] sm:min-w-[16px] sm:h-[16px] px-0.5 sm:px-1 rounded-full bg-[#C86D7E] dark:bg-[#B87681] text-white text-[9px] font-bold flex items-center justify-center tabular-nums transition-transform ${
                  cartPop ? 'scale-125' : 'scale-100'
                }`}
              >
                {cartCount >= 10 ? '10+' : cartCount}
              </span>
            )}
          </button>

          {/* More Menu */}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              aria-label={isBn ? 'আরও অপশন' : 'More Options'}
              aria-expanded={moreMenuOpen}
              className="p-1 sm:p-2 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#22201E] text-[#171717] dark:text-[#F5F2EA]"
            >
              <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#FFFFFF] dark:bg-[#1A1918] border border-[#E6E1D8] dark:border-[#2C2926] shadow-xl py-2 z-50 text-xs">

                <button
                  type="button"
                  onClick={() => {
                    toggleBatterySaver();
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F5F2EA] dark:hover:bg-[#262421] text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <BatteryCharging className="w-4 h-4" />
                    {isBn ? 'ব্যাটারি সাশ্রয়' : 'Battery Saver'}
                  </span>
                  <span className="text-[10px] opacity-60">{batterySaver ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onOpenAccount('security');
                  }}
                  className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F5F2EA] dark:hover:bg-[#262421] text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4" />
                    {isBn ? 'নিরাপত্তা ও সিংক' : 'Security & Sync'}
                  </span>
                  <span className="text-[11px] opacity-65">
                    {syncStatus === 'synced'
                      ? isBn
                        ? 'সিংকড'
                        : 'Synced'
                      : syncStatus === 'offline-queued'
                      ? isBn
                        ? 'অফলাইন'
                        : 'Offline'
                      : isBn
                      ? 'সুরক্ষিত'
                      : 'Encrypted'}
                  </span>
                </button>

                {onSelectSection && (
                  <>
                    <div className="my-1.5 border-t border-[#E8E6E3] dark:border-[#2E2C29]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onSelectSection('dress');
                      }}
                      className={`w-full px-4 py-2 text-left hover:bg-[#F5F2EA] dark:hover:bg-[#262421] ${
                        activeSection === 'dress' ? 'font-bold text-[#C86D7E] dark:text-[#D8A0A8]' : 'font-medium text-[#171717]/85 dark:text-[#F5F2EA]/85'
                      }`}
                    >
                      {isBn ? 'ড্রেস ও ফ্যাশন' : 'Dress & Fashion'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onSelectSection('skincare');
                      }}
                      className={`w-full px-4 py-2 text-left hover:bg-[#F5F2EA] dark:hover:bg-[#262421] ${
                        activeSection === 'skincare' ? 'font-bold text-[#C86D7E] dark:text-[#D8A0A8]' : 'font-medium text-[#171717]/85 dark:text-[#F5F2EA]/85'
                      }`}
                    >
                      {isBn ? 'স্কিনকেয়ার' : 'Skincare'}
                    </button>
                    {beautyHeaderConfig?.enabled !== false && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onSelectSection('beauty_parlour');
                          }}
                          className={`w-full px-4 py-2 text-left hover:bg-[#F5F2EA] dark:hover:bg-[#262421] ${
                            activeSection === 'beauty_parlour'
                              ? 'font-bold text-[#C86D7E] dark:text-[#D8A0A8]'
                              : 'font-semibold text-[#C86D7E] dark:text-[#D8A0A8]'
                          }`}
                        >
                          {isBn
                            ? beautyHeaderConfig?.labelBn || 'বিউটি পার্লার'
                            : beautyHeaderConfig?.labelEn || 'Beauty Parlour'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onOpenAccount('beauty-bookings');
                          }}
                          className="w-full px-4 py-2 text-left text-[#171717]/80 dark:text-[#F5F2EA]/80 hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
                        >
                          {isBn ? 'আমার পার্লার বুকিং' : 'My Parlour Bookings'}
                        </button>
                      </>
                    )}
                  </>
                )}

                <div className="my-1.5 border-t border-[#E8E6E3] dark:border-[#2E2C29]" />

                {(
                  [
                    { key: 'delivery', label: isBn ? 'ডেলিভারি তথ্য' : 'Delivery Info' },
                    { key: 'payment', label: isBn ? 'পেমেন্ট তথ্য' : 'Payment Info' },
                    { key: 'return', label: isBn ? 'রিটার্ন ও এক্সচেঞ্জ' : 'Returns & Exchange' },
                    { key: 'about', label: isBn ? 'ALVINA সম্পর্কে' : 'About ALVINA' },
                    { key: 'privacy', label: isBn ? 'প্রাইভেসি নীতি' : 'Privacy Policy' },
                    { key: 'terms', label: isBn ? 'শর্তাবলী' : 'Terms & Conditions' },
                    { key: 'faq', label: isBn ? 'প্রশ্নোত্তর (FAQ)' : 'Help & FAQ' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      onOpenInfo(item.key);
                    }}
                    className="w-full px-4 py-2 text-left text-[#171717]/80 dark:text-[#F5F2EA]/80 hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Account Pill */}
          <button
            type="button"
            onClick={() => onOpenAccount('overview')}
            aria-label={isLoggedIn ? (isBn ? 'আমার অ্যাকাউন্ট' : 'My Account') : isBn ? 'লগইন' : 'Login'}
            className="flex items-center gap-1.5 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/85 dark:bg-[#1E1D1B] hover:border-[#C86D7E] dark:hover:border-[#C98A94] text-[#171717] dark:text-[#F5F2EA] transition-colors"
          >
            <User className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden lg:inline text-xs font-semibold max-w-[90px] truncate whitespace-nowrap">
              {isLoggedIn ? userProfile?.displayName?.split(' ')[0] || (isBn ? 'অ্যাকাউন্ট' : 'Account') : isBn ? 'লগইন' : 'Login'}
            </span>
          </button>

          {/* Interactive PullCord Theme Switcher */}
          <div className="relative w-6 sm:w-8 h-14 sm:h-16 flex items-center justify-center shrink-0 z-30">
            <PullCord
              pulled={darkMode}
              onPull={toggleDarkMode}
              config={pullCordConfig}
              ariaLabel={
                darkMode
                  ? isBn
                    ? 'লাইট থিমে পরিবর্তন করতে কর্ড টানুন'
                    : 'Pull cord to switch to Light theme'
                  : isBn
                  ? 'ডার্ক থিমে পরিবর্তন করতে কর্ড টানুন'
                  : 'Pull cord to switch to Dark theme'
              }
              className="alvina-header-pullcord"
            />
          </div>
        </div>
      </div>

      {/* Mobile Search Drawer */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 border-t border-[#E6E1D8] dark:border-[#2C2926] pt-2.5 bg-[#FAF8F4] dark:bg-[#141413]">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[#171717]/50 dark:text-[#F5F2EA]/50 absolute left-3" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'নাম, SKU, রঙ বা ক্যাটাগরি খুঁজুন...' : 'Search dresses, skincare, SKU...'}
              className="w-full pl-9 pr-8 py-2 text-sm bg-[#F5F2EA] dark:bg-[#1F1E1C] rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 text-[#171717]/60 dark:text-[#F5F2EA]/60"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-[#E8E6E3] dark:divide-[#2E2C29]">
              {searchResults.length === 0 ? (
                <p className="text-xs py-3 text-center text-[#171717]/60 dark:text-[#F5F2EA]/60">
                  {isBn ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found.'}
                </p>
              ) : (
                searchResults.map((item) => {
                  const d = resolveProductDiscount(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleChooseSearchProduct(item)}
                      className="w-full flex items-center gap-3 py-2 text-left"
                    >
                      <img src={item.images[0]} alt={item.name} className="w-10 h-10 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{item.name}</p>
                        <p className="text-[11px] opacity-60">
                          {item.categoryLabel} · {item.sku}
                        </p>
                      </div>
                      <span className="text-xs font-semibold tabular-nums">{formatTaka(d.finalPrice, language)}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
      {/* Section Navigation Bar with Hover Mega Menus (Desktop) & Tap-to-Expand (Mobile) */}
      {onSelectSection && (
        <nav
          ref={megaMenuWrapperRef}
          aria-label={isBn ? 'প্রধান বিভাগসমূহ' : 'Primary Divisions'}
          onMouseLeave={() => {
            megaCloseTimerRef.current = window.setTimeout(() => setOpenMegaMenu(null), 120);
          }}
          onMouseEnter={() => {
            if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
          }}
          className="relative border-t border-[#E6E1D8]/80 dark:border-[#2C2926]/80 bg-[#FAF8F4] dark:bg-[#141413]"
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-center sm:justify-start gap-4 sm:gap-8">
            {/* DRESS Tab + Mega Menu Trigger */}
            <div
              className="flex items-center gap-0.5"
              onMouseEnter={() => {
                if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
                setOpenMegaMenu('dress');
              }}
            >
              <button
                type="button"
                onClick={() => handleChooseNavCategory('dress', 'all')}
                className={`py-2.5 text-xs sm:text-[13px] tracking-[0.12em] uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  activeSection === 'dress'
                    ? 'border-[#C86D7E] dark:border-[#C98A94] text-[#C86D7E] dark:text-[#D8A0A8] font-bold'
                    : 'border-transparent text-[#171717]/75 dark:text-[#F5F2EA]/75 hover:text-[#171717] dark:hover:text-[#F5F2EA] font-semibold'
                }`}
              >
                {isBn ? 'ড্রেস' : 'DRESS'}
              </button>
              <button
                type="button"
                aria-label={isBn ? 'ড্রেস ক্যাটাগরি' : 'Toggle Dress Categories'}
                aria-expanded={openMegaMenu === 'dress' || mobileExpandedDiv === 'dress'}
                onClick={() => {
                  setMobileExpandedDiv((prev) => (prev === 'dress' ? null : 'dress'));
                  setOpenMegaMenu((prev) => (prev === 'dress' ? null : 'dress'));
                }}
                className="p-1 text-[#171717]/60 dark:text-[#F5F2EA]/60 hover:text-[#C86D7E] cursor-pointer"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openMegaMenu === 'dress' || mobileExpandedDiv === 'dress' ? 'rotate-180 text-[#C86D7E]' : ''
                  }`}
                />
              </button>
            </div>

            {/* SKINCARE Tab + Mega Menu Trigger */}
            <div
              className="flex items-center gap-0.5"
              onMouseEnter={() => {
                if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
                setOpenMegaMenu('skincare');
              }}
            >
              <button
                type="button"
                onClick={() => handleChooseNavCategory('skincare', 'all')}
                className={`py-2.5 text-xs sm:text-[13px] tracking-[0.12em] uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  activeSection === 'skincare'
                    ? 'border-[#C86D7E] dark:border-[#C98A94] text-[#C86D7E] dark:text-[#D8A0A8] font-bold'
                    : 'border-transparent text-[#171717]/75 dark:text-[#F5F2EA]/75 hover:text-[#171717] dark:hover:text-[#F5F2EA] font-semibold'
                }`}
              >
                {isBn ? 'স্কিনকেয়ার' : 'SKINCARE'}
              </button>
              <button
                type="button"
                aria-label={isBn ? 'স্কিনকেয়ার ক্যাটাগরি' : 'Toggle Skincare Categories'}
                aria-expanded={openMegaMenu === 'skincare' || mobileExpandedDiv === 'skincare'}
                onClick={() => {
                  setMobileExpandedDiv((prev) => (prev === 'skincare' ? null : 'skincare'));
                  setOpenMegaMenu((prev) => (prev === 'skincare' ? null : 'skincare'));
                }}
                className="p-1 text-[#171717]/60 dark:text-[#F5F2EA]/60 hover:text-[#C86D7E] cursor-pointer"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    openMegaMenu === 'skincare' || mobileExpandedDiv === 'skincare' ? 'rotate-180 text-[#C86D7E]' : ''
                  }`}
                />
              </button>
            </div>

            {/* BEAUTY PARLOUR Tab + Mega Menu Trigger */}
            {(beautyHeaderConfig?.enabled ?? true) && (() => {
              const visMobile = beautyHeaderConfig?.visibleOnMobile ?? true;
              const visTablet = beautyHeaderConfig?.visibleOnTablet ?? true;
              const visDesktop = beautyHeaderConfig?.visibleOnDesktop ?? true;
              const visClass = [
                visMobile ? 'inline-flex' : 'hidden',
                visTablet ? 'sm:inline-flex' : 'sm:hidden',
                visDesktop ? 'lg:inline-flex' : 'lg:hidden',
              ].join(' ');
              const label = isBn
                ? beautyHeaderConfig?.labelBn || 'বিউটি পার্লার'
                : beautyHeaderConfig?.labelEn || 'BEAUTY PARLOUR';
              return (
                <div
                  className={`${visClass} items-center gap-0.5`}
                  onMouseEnter={() => {
                    if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
                    setOpenMegaMenu('beauty_parlour');
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleChooseNavCategory('beauty_parlour', 'All')}
                    className={`py-2.5 text-xs sm:text-[13px] tracking-[0.12em] uppercase whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                      activeSection === 'beauty_parlour'
                        ? 'border-[#C86D7E] dark:border-[#C98A94] text-[#C86D7E] dark:text-[#D8A0A8] font-bold'
                        : 'border-transparent text-[#171717]/75 dark:text-[#F5F2EA]/75 hover:text-[#C86D7E] dark:hover:text-[#D8A0A8] font-semibold'
                    }`}
                  >
                    <span>{label}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={isBn ? 'পার্লার ক্যাটাগরি' : 'Toggle Beauty Categories'}
                    aria-expanded={openMegaMenu === 'beauty_parlour' || mobileExpandedDiv === 'beauty_parlour'}
                    onClick={() => {
                      setMobileExpandedDiv((prev) => (prev === 'beauty_parlour' ? null : 'beauty_parlour'));
                      setOpenMegaMenu((prev) => (prev === 'beauty_parlour' ? null : 'beauty_parlour'));
                    }}
                    className="p-1 text-[#171717]/60 dark:text-[#F5F2EA]/60 hover:text-[#C86D7E] cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        openMegaMenu === 'beauty_parlour' || mobileExpandedDiv === 'beauty_parlour'
                          ? 'rotate-180 text-[#C86D7E]'
                          : ''
                      }`}
                    />
                  </button>
                </div>
              );
            })()}
          </div>

          {/* Desktop Hover Mega Menu Panel */}
          {openMegaMenu && (
            <div className="hidden md:block absolute left-0 right-0 top-full z-50 bg-[#FFFFFF] dark:bg-[#191816] border-b border-[#E6E1D8] dark:border-[#2C2926] shadow-2xl">
              <div className="max-w-7xl mx-auto px-6 py-5 grid grid-cols-12 gap-6 items-start">
                <div className="col-span-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#C86D7E] dark:text-[#D8A0A8] mb-3">
                    {openMegaMenu === 'dress'
                      ? isBn ? 'ড্রেস ক্যাটাগরি' : 'Dress Categories'
                      : openMegaMenu === 'skincare'
                      ? isBn ? 'স্কিনকেয়ার ক্যাটাগরি' : 'Skincare Categories'
                      : isBn ? 'বিউটি পার্লার সার্ভিস' : 'Beauty Parlour Artistry'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {openMegaMenu === 'dress' &&
                      DRESS_SUBCATEGORIES.map((sub) => {
                        const catId = sub.id === 'all-dress' ? 'all' : sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleChooseNavCategory('dress', catId)}
                            className="px-3 py-1.5 rounded-lg text-left text-xs font-medium hover:bg-[#F5F2EA] dark:hover:bg-[#24221F] hover:text-[#C86D7E] transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <span>{isBn ? sub.label : sub.labelEn}</span>
                            <ChevronRight className="w-3 h-3 opacity-50" />
                          </button>
                        );
                      })}
                    {openMegaMenu === 'skincare' &&
                      SKINCARE_SUBCATEGORIES.map((sub) => {
                        const catId = sub.id === 'all-skincare' ? 'all' : sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleChooseNavCategory('skincare', catId)}
                            className="px-3 py-1.5 rounded-lg text-left text-xs font-medium hover:bg-[#F5F2EA] dark:hover:bg-[#24221F] hover:text-[#C86D7E] transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <span>{isBn ? sub.label : sub.labelEn}</span>
                            <ChevronRight className="w-3 h-3 opacity-50" />
                          </button>
                        );
                      })}
                    {openMegaMenu === 'beauty_parlour' &&
                      beautyCategories.map((bcat) => (
                        <button
                          key={bcat.id}
                          type="button"
                          onClick={() => handleChooseNavCategory('beauty_parlour', bcat.id)}
                          className="px-3 py-1.5 rounded-lg text-left text-xs font-medium hover:bg-[#F5F2EA] dark:hover:bg-[#24221F] hover:text-[#C86D7E] transition-colors flex items-center justify-between cursor-pointer"
                        >
                          <span>{isBn ? bcat.labelBn : bcat.labelEn}</span>
                          <ChevronRight className="w-3 h-3 opacity-50" />
                        </button>
                      ))}
                  </div>
                </div>

                <div className="col-span-7">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] opacity-60 mb-3">
                    {openMegaMenu === 'beauty_parlour'
                      ? isBn ? 'ইন-পার্লার অভিজ্ঞতা' : 'In-Parlour Studio Experience'
                      : isBn ? 'জনপ্রিয় কালেকশন' : 'Featured Highlights'}
                  </p>
                  {openMegaMenu === 'beauty_parlour' ? (
                    <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926] flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#C86D7E]">
                          <Sparkles className="w-4 h-4" />
                          <span>{isBn ? 'অ্যাডাবর, মোহাম্মদপুর স্টুডিও' : 'Private In-Parlour Appointments'}</span>
                        </div>
                        <p className="text-xs opacity-75 mt-1 leading-relaxed">
                          {isBn
                            ? 'ব্রাইডাল, পার্টি মেকআপ, হেয়ার ও স্কিন কেয়ারের জন্য রিয়েল-টাইম ক্যালেন্ডার দেখে স্লট বুক করুন।'
                            : 'Check live calendar availability & reserve your bridal, glam makeup, hair, or facial slot.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleChooseNavCategory('beauty_parlour', 'All')}
                        className="px-4 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        {isBn ? 'বুকিং ও সার্ভিস দেখুন' : 'Explore & Book'}
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-3">
                      {(openMegaMenu === 'dress' ? dressThumbCards : skincareThumbCards).map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => handleChooseNavCategory(card.department, card.category)}
                          className="group text-left rounded-xl overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#22201E] hover:border-[#C86D7E] transition-colors cursor-pointer"
                        >
                          <div className="aspect-[4/3] overflow-hidden">
                            <img
                              src={card.image}
                              alt={isBn ? card.label : card.labelEn}
                              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <p className="px-2.5 py-2 text-[11px] font-semibold truncate">
                            {isBn ? card.label : card.labelEn}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Tap-to-Expand Submenu Drawer */}
          {mobileExpandedDiv && (
            <div className="md:hidden px-4 py-3 border-t border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#191816] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C86D7E]">
                  {mobileExpandedDiv === 'dress'
                    ? isBn ? 'ড্রেস ক্যাটাগরি' : 'Dress Categories'
                    : mobileExpandedDiv === 'skincare'
                    ? isBn ? 'স্কিনকেয়ার ক্যাটাগরি' : 'Skincare Categories'
                    : isBn ? 'বিউটি পার্লার' : 'Beauty Parlour'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileExpandedDiv(null)}
                  className="p-1 text-xs opacity-60"
                  aria-label="Close mobile menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mobileExpandedDiv === 'dress' &&
                  DRESS_SUBCATEGORIES.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleChooseNavCategory('dress', sub.id === 'all-dress' ? 'all' : sub.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F5F2EA] dark:bg-[#22201E] text-xs font-medium"
                    >
                      {isBn ? sub.label : sub.labelEn}
                    </button>
                  ))}
                {mobileExpandedDiv === 'skincare' &&
                  SKINCARE_SUBCATEGORIES.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleChooseNavCategory('skincare', sub.id === 'all-skincare' ? 'all' : sub.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F5F2EA] dark:bg-[#22201E] text-xs font-medium"
                    >
                      {isBn ? sub.label : sub.labelEn}
                    </button>
                  ))}
                {mobileExpandedDiv === 'beauty_parlour' &&
                  beautyCategories.map((bcat) => (
                    <button
                      key={bcat.id}
                      type="button"
                      onClick={() => handleChooseNavCategory('beauty_parlour', bcat.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F5F2EA] dark:bg-[#22201E] text-xs font-medium"
                    >
                      {isBn ? bcat.labelBn : bcat.labelEn}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};
