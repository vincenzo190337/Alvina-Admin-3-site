/**
 * ALVINA ERP - GLOBAL HEADER
 * Houses compact store switcher, search palette, quick nav links, Demo Mode toggle/reset,
 * notification bell popover + See All, sound controls, White/Dark theme switcher,
 * live website trigger, language toggle, and authenticated user profile menu.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  Search,
  Bell,
  Globe,
  MessageCircle,
  ExternalLink,
  Store,
  ChevronDown,
  Shield,
  LogOut,
  Settings,
  Check,
  PlusCircle,
  ListOrdered,
  ShoppingBag,
  Receipt,
  Package,
  Palette,
  Sun,
  Monitor,
  Volume2,
  VolumeX,
  CheckCheck,
  ArrowRight,
  Clock,
  FlaskConical,
  RotateCcw,
} from 'lucide-react';
import { Store as StoreType, Language, AdminThemeMode } from '../types';
import { notificationService, SystemNotification } from '../services/notifications/notificationsService';
import { UserRole } from '../services/permissions/permissionsService';
import { sounds, SoundPreferencesSnapshot } from '../utils/soundEffects';

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarExpanded?: boolean;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenPublicWebsite?: () => void;
  lang: Language;
  onToggleLanguage: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  adminThemeMode: AdminThemeMode;
  onChangeAdminThemeMode: (mode: AdminThemeMode) => void;
  isAppearanceDrawerOpen?: boolean;
  onToggleAppearanceDrawer?: () => void;
  onOpenWhatsApp?: () => void;
  stores?: StoreType[];
  currentStoreId?: string;
  onSwitchStore?: (storeId: string) => void;
  userName: string;
  userEmail?: string;
  userRole?: UserRole | string;
  onLogout: () => void;
  onNavigate: (pageId: string) => void;
  demoMode?: boolean;
  onToggleDemoMode?: (enabled?: boolean) => void;
  onResetDemoData?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  isSidebarExpanded = false,
  onOpenSearch,
  onOpenNotifications,
  onOpenPublicWebsite,
  lang,
  onToggleLanguage,
  adminThemeMode,
  onChangeAdminThemeMode,
  isAppearanceDrawerOpen = false,
  onToggleAppearanceDrawer,
  onOpenWhatsApp,
  stores = [],
  currentStoreId,
  onSwitchStore,
  userName,
  userEmail,
  userRole = 'Admin',
  onLogout,
  onNavigate,
  demoMode = false,
  onToggleDemoMode,
  onResetDemoData,
}) => {
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [soundState, setSoundState] = useState<SoundPreferencesSnapshot>(() => sounds.getSnapshot());
  const [isStoreMenuOpen, setIsStoreMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isSoundMenuOpen, setIsSoundMenuOpen] = useState(false);
  const [isBellPopoverOpen, setIsBellPopoverOpen] = useState(false);

  const storeMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const soundMenuRef = useRef<HTMLDivElement>(null);
  const bellMenuRef = useRef<HTMLDivElement>(null);
  const isBn = lang === 'bn';

  const closeAllMenus = () => {
    setIsStoreMenuOpen(false);
    setIsUserMenuOpen(false);
    setIsThemeMenuOpen(false);
    setIsSoundMenuOpen(false);
    setIsBellPopoverOpen(false);
  };

  useEffect(() => {
    setNotifications(notificationService.getNotifications());
    const unsub = notificationService.subscribe(() => {
      setNotifications(notificationService.getNotifications());
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsubSound = sounds.subscribe(setSoundState);
    return unsubSound;
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isStoreMenuOpen && storeMenuRef.current && !storeMenuRef.current.contains(target)) {
        setIsStoreMenuOpen(false);
      }
      if (isUserMenuOpen && userMenuRef.current && !userMenuRef.current.contains(target)) {
        setIsUserMenuOpen(false);
      }
      if (isThemeMenuOpen && themeMenuRef.current && !themeMenuRef.current.contains(target)) {
        setIsThemeMenuOpen(false);
      }
      if (isSoundMenuOpen && soundMenuRef.current && !soundMenuRef.current.contains(target)) {
        setIsSoundMenuOpen(false);
      }
      if (isBellPopoverOpen && bellMenuRef.current && !bellMenuRef.current.contains(target)) {
        setIsBellPopoverOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllMenus();
      }
    };
    const handleOverlayReset = () => closeAllMenus();
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('alvina:close-overlays', handleOverlayReset);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('alvina:close-overlays', handleOverlayReset);
    };
  }, [isStoreMenuOpen, isUserMenuOpen, isThemeMenuOpen, isSoundMenuOpen, isBellPopoverOpen]);

  const activeNotifications = notifications.filter((n) => !n.isArchived);
  const unreadCount = activeNotifications.filter((n) => !n.isRead).length;
  const recentNotifications = activeNotifications.slice(0, 8);
  const currentStore = stores.find((s) => s.id === currentStoreId) || stores[0];

  const quickHeaderOptions = [
    {
      id: 'manual_orders',
      label: isBn ? 'নতুন অর্ডার' : 'New Order',
      icon: PlusCircle,
    },
    {
      id: 'all_orders',
      label: isBn ? 'অর্ডার লিস্ট' : 'Order List',
      icon: ListOrdered,
    },
    {
      id: 'website_orders',
      label: isBn ? 'ওয়েবসাইট অর্ডার' : 'Website Orders',
      icon: ShoppingBag,
    },
    {
      id: 'product_catalogue',
      label: isBn ? 'পণ্যসমূহ' : 'Products',
      icon: Package,
    },
    {
      id: 'new_sale',
      label: isBn ? 'শোরুম পিওএস' : 'Showroom POS',
      icon: Receipt,
    },
  ];

  const handleNavigateClean = (pageId: string) => {
    closeAllMenus();
    window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
    onNavigate(pageId);
  };

  return (
    <header
      className="sticky top-0 z-30 min-h-14 border-b border-[var(--admin-border)] px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 text-[var(--admin-text)]"
      style={{ backgroundColor: 'var(--admin-header, #FFFFFF)' }}
    >
      {/* Left: Sidebar Toggle & Compact Store Box */}
      <div className="flex items-center gap-1.5 shrink-0">
        {!isSidebarExpanded ? (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] transition-colors cursor-pointer"
            title={isBn ? 'সাইডবার খুলুন' : 'Open Sidebar'}
            aria-label={isBn ? 'সাইডবার খুলুন' : 'Open Sidebar'}
          >
            <Menu className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] transition-colors cursor-pointer"
            title={isBn ? 'সাইডবার টগল' : 'Toggle Sidebar'}
            aria-label={isBn ? 'সাইডবার টগল' : 'Toggle Sidebar'}
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        {/* Ultra-Compact Store Box */}
        {stores.length > 0 && (
          <div className="relative" ref={storeMenuRef}>
            <button
              type="button"
              onClick={() => {
                const next = !isStoreMenuOpen;
                closeAllMenus();
                setIsStoreMenuOpen(next);
              }}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[10px] leading-tight font-semibold text-[var(--admin-text)] transition-colors cursor-pointer"
              title={currentStore?.name || 'ALVINA'}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: currentStore?.brandColors?.primaryAccent || '#0F2342' }}
              />
              <Store className="w-2.5 h-2.5 text-[var(--admin-accent)] shrink-0" />
              <span className="hidden xl:inline-block max-w-[70px] truncate">
                {currentStore?.name || 'ALVINA'}
              </span>
              <ChevronDown className="w-2 h-2 text-[var(--admin-text-muted)] shrink-0" />
            </button>

            {isStoreMenuOpen && (
              <div className="absolute left-0 mt-2 w-60 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm p-1.5 z-50">
                <div className="px-3 py-2 text-[11px] font-bold text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase tracking-wider">
                  {isBn ? 'স্টোর বা আউটলেট নির্বাচন' : 'Switch Active Store'}
                </div>
                <div className="py-1 space-y-0.5 max-h-64 overflow-y-auto">
                  {stores.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        if (onSwitchStore) onSwitchStore(s.id);
                        setIsStoreMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl font-medium transition-colors text-left cursor-pointer ${
                        currentStoreId === s.id
                          ? 'bg-[#0F2342] text-white keep-white'
                          : 'text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0 border border-white/40"
                          style={{ backgroundColor: s.brandColors?.primaryAccent || '#0F2342' }}
                        />
                        <div className="min-w-0">
                          <div className={`font-semibold truncate ${currentStoreId === s.id ? 'text-white keep-white' : ''}`}>
                            {s.name}
                          </div>
                          <div className={`text-[10px] truncate ${currentStoreId === s.id ? 'text-slate-200 keep-white' : 'text-[var(--admin-text-muted)]'}`}>
                            {s.type}
                          </div>
                        </div>
                      </div>
                      {currentStoreId === s.id && <Check className="w-4 h-4 text-white keep-white shrink-0" />}
                    </button>
                  ))}
                </div>
                <div className="pt-1 mt-1 border-t border-[var(--admin-border)]">
                  <button
                    type="button"
                    onClick={() => handleNavigateClean('business_profile')}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold text-[var(--admin-accent)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{isBn ? 'স্টোর ম্যানেজ ও তৈরি করুন' : 'Create / Manage Stores'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Center: Compact Search Trigger + 5 Header Quick Options */}
      <div className="flex-1 flex items-center justify-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden md:flex items-center justify-between gap-2 w-36 lg:w-40 shrink-0 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Search className="w-3.5 h-3.5 text-[var(--admin-accent)] shrink-0" />
            <span className="truncate">{isBn ? 'সার্চ...' : 'Search...'}</span>
          </span>
          <kbd className="px-1 py-0.5 text-[10px] font-semibold text-[var(--admin-text-muted)] bg-[var(--admin-surface)] rounded border border-[var(--admin-border)] shrink-0">
            Ctrl+K
          </kbd>
        </button>

        {/* 5 Header Quick Action Options */}
        <nav
          aria-label={isBn ? 'দ্রুত মেনু' : 'Quick Header Menu'}
          className="hidden lg:flex items-center gap-1 overflow-x-auto"
        >
          {quickHeaderOptions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateClean(item.id)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] hover:border-[#0F2342] text-[11px] font-semibold text-[var(--admin-text)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Icon className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right Controls: Demo Mode Toggle, Search, WhatsApp, Theme Switcher, Sound Controls, Live Website, Notifications Bell, Lang, User */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Isolated Demo Mode Switcher / Reset */}
        {onToggleDemoMode && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleDemoMode(!demoMode)}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                demoMode
                  ? 'bg-[#0F2342] border-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)] hover:border-[#0F2342] hover:bg-[var(--admin-soft-bg)]'
              }`}
              title={demoMode ? 'Exit isolated Demo Mode & restore production data' : 'Switch to isolated Demo Sandbox Mode'}
            >
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{demoMode ? 'DEMO ON' : 'Demo'}</span>
            </button>
            {demoMode && onResetDemoData && (
              <button
                type="button"
                onClick={onResetDemoData}
                className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:opacity-85 transition-colors cursor-pointer"
                title="Reset Demo Data to Fresh State"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Mobile search button */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="md:hidden p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] transition-colors cursor-pointer"
          title={isBn ? 'সার্চ' : 'Search'}
        >
          <Search className="w-4 h-4" />
        </button>

        {/* WhatsApp Quick Trigger */}
        {onOpenWhatsApp && (
          <button
            type="button"
            onClick={onOpenWhatsApp}
            className="p-1.5 rounded-lg text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
            title={isBn ? 'হোয়াটসঅ্যাপ চ্যাট' : 'WhatsApp Support Chat'}
          >
            <MessageCircle className="w-4 h-4" />
          </button>
        )}

        {/* Header Customize Appearance Button (Opens right-side drawer without blurring/dimming page) */}
        <div className="relative" ref={themeMenuRef}>
          <button
            type="button"
            data-theme-drawer-trigger="true"
            onClick={() => {
              closeAllMenus();
              if (onToggleAppearanceDrawer) {
                onToggleAppearanceDrawer();
              } else {
                setIsThemeMenuOpen((prev) => !prev);
              }
            }}
            aria-haspopup="dialog"
            aria-expanded={onToggleAppearanceDrawer ? isAppearanceDrawerOpen : isThemeMenuOpen}
            aria-label={isBn ? 'অ্যাপিয়ারেন্স ও থিম কাস্টমাইজ করুন' : 'Customize appearance & theme'}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              (onToggleAppearanceDrawer ? isAppearanceDrawerOpen : isThemeMenuOpen)
                ? 'bg-[var(--admin-accent-soft)] border-[var(--admin-accent)] text-[var(--admin-accent)]'
                : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-accent)] hover:border-[var(--admin-accent)] hover:bg-[var(--admin-accent-soft)]'
            }`}
            title={isBn ? 'থিম ও অ্যাপিয়ারেন্স কাস্টমাইজ করুন' : 'Customize Appearance & Theme'}
          >
            <Palette className="w-4 h-4" />
          </button>

          {!onToggleAppearanceDrawer && isThemeMenuOpen && (
            <div
              role="menu"
              aria-label={isBn ? 'অ্যাডমিন থিম' : 'Admin Themes'}
              className="absolute right-0 mt-2 w-56 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm p-1.5 z-50"
            >
              <div className="px-3 py-1.5 text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider border-b border-[var(--admin-border)]">
                {isBn ? 'অ্যাডমিন থিম' : 'Admin Theme'}
              </div>
              <div className="py-1 space-y-0.5">
                {[
                  {
                    id: 'system' as AdminThemeMode,
                    labelEn: 'System Color',
                    labelBn: 'সিস্টেম কালার',
                    descEn: 'Matches Device / OS Color',
                    descBn: 'ডিভাইসের সিস্টেম কালার অনুযায়ী',
                    swatch: '#F1F5F9',
                    swatchBorder: '#F472B6',
                    icon: Monitor,
                    iconClass: 'text-[#9D174D]',
                  },
                  {
                    id: 'white' as AdminThemeMode,
                    labelEn: 'Light White',
                    labelBn: 'হোয়াইট থিম',
                    descEn: 'Clean White + Slate Text',
                    descBn: 'সাদা ব্যাকগ্রাউন্ড ও পরিষ্কার লেখা',
                    swatch: '#FFFFFF',
                    swatchBorder: '#CBD5E1',
                    icon: Sun,
                    iconClass: 'text-[#0F172A]',
                  },
                ].map((opt) => {
                  const active = (adminThemeMode === 'white' ? 'white' : 'system') === opt.id;
                  const IconComp = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        onChangeAdminThemeMode(opt.id);
                        setIsThemeMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--admin-accent-soft)] text-[var(--admin-accent)] border border-[var(--admin-accent)] font-bold'
                          : 'text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0"
                          style={{ backgroundColor: opt.swatch, borderColor: opt.swatchBorder }}
                        >
                          <IconComp className={`w-3 h-3 ${opt.iconClass}`} />
                        </span>
                        <div className="min-w-0">
                          <div className="leading-tight truncate">
                            {isBn ? opt.labelBn : opt.labelEn}
                          </div>
                          <div className="text-[10px] truncate text-[var(--admin-text-muted)]">
                            {isBn ? opt.descBn : opt.descEn}
                          </div>
                        </div>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Notification Sound Control Shortcut */}
        <div className="relative" ref={soundMenuRef}>
          <button
            type="button"
            onClick={() => {
              const next = !isSoundMenuOpen;
              closeAllMenus();
              setIsSoundMenuOpen(next);
            }}
            aria-haspopup="dialog"
            aria-expanded={isSoundMenuOpen}
            aria-label={isBn ? 'নোটিফিকেশন সাউন্ড কন্ট্রোল' : 'Notification Sound Controls'}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isSoundMenuOpen
                ? 'bg-[var(--admin-soft-bg)] border-[#0F2342] text-[var(--admin-accent)]'
                : soundState.muted
                  ? 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:border-[#0F2342] hover:text-[var(--admin-text)]'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-accent)] hover:border-[#0F2342] hover:bg-[var(--admin-soft-bg)]'
            }`}
            title={
              soundState.muted
                ? isBn
                  ? 'সাউন্ড মিউট আছে'
                  : 'Sound Muted'
                : isBn
                  ? `নোটিফিকেশন সাউন্ড (${soundState.volume}%)`
                  : `Notification Sound (${soundState.volume}%)`
            }
          >
            {soundState.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {isSoundMenuOpen && (
            <div
              role="dialog"
              aria-label={isBn ? 'নোটিফিকেশন সাউন্ড সেটিংস' : 'Notification Sound Controls'}
              className="absolute right-0 mt-2 w-64 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm p-3 z-50 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--admin-border)]">
                <span className="text-[11px] font-bold text-[var(--admin-text)] uppercase tracking-wider">
                  {isBn ? 'অ্যালার্ট সাউন্ড' : 'Alert Sound'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                    soundState.muted
                      ? 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                      : 'bg-[var(--admin-soft-bg)] border-[#0F2342]/30 text-[var(--admin-soft-text)]'
                  }`}
                >
                  {soundState.muted
                    ? isBn
                      ? 'মিউট'
                      : 'Muted'
                    : isBn
                      ? `সক্রিয় ${soundState.volume}%`
                      : `Active ${soundState.volume}%`}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="alvina-sound-volume" className="font-semibold text-[var(--admin-text-muted)]">
                    {isBn ? 'ভলিউম লেভেল' : 'Volume'}
                  </label>
                  <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums">
                    {soundState.volume}%
                  </span>
                </div>
                <input
                  id="alvina-sound-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={soundState.volume}
                  onChange={(e) => sounds.setVolume(Number(e.target.value))}
                  aria-label={isBn ? 'নোটিফিকেশন ভলিউম' : 'Notification Volume'}
                  className="w-full h-1.5 rounded-lg accent-[#0F2342] cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => sounds.toggleMute()}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  soundState.muted
                    ? 'bg-[#0F2342] border-[#0F2342] text-white keep-white hover:bg-[#173461]'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
                }`}
              >
                {soundState.muted ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>
                  {soundState.muted
                    ? isBn
                      ? 'সাউন্ড চালু করুন'
                      : 'Unmute Sound'
                    : isBn
                      ? 'সাউন্ড মিউট করুন'
                      : 'Mute Sound'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Live Public Website Button */}
        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            if (onOpenPublicWebsite) {
              onOpenPublicWebsite();
            } else {
              handleNavigateClean('website_overview');
            }
          }}
          className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--admin-soft-bg)] hover:border-[#0F2342] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-soft-text)] transition-colors cursor-pointer"
          title={isBn ? 'লাইভ ওয়েবসাইট দেখুন' : 'Open Live Website'}
        >
          <ExternalLink className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
          <span className="hidden xl:inline">{isBn ? 'ওয়েবসাইট' : 'Website'}</span>
        </button>

        {/* Notification Bell with Popover beside Bell + See All */}
        <div className="relative" ref={bellMenuRef}>
          <button
            type="button"
            onClick={() => {
              const next = !isBellPopoverOpen;
              closeAllMenus();
              setIsBellPopoverOpen(next);
            }}
            aria-haspopup="dialog"
            aria-expanded={isBellPopoverOpen}
            className={`relative p-1.5 rounded-lg transition-colors cursor-pointer ${
              isBellPopoverOpen
                ? 'bg-[var(--admin-soft-bg)] text-[var(--admin-accent)]'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)]'
            }`}
            title={isBn ? 'নোটিফিকেশন তালিকা' : 'Notifications'}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#0F2342] text-white keep-white text-[9px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isBellPopoverOpen && (
            <div
              role="dialog"
              aria-label={isBn ? 'সাম্প্রতিক নোটিফিকেশন' : 'Recent Notifications'}
              className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm z-50 overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-surface-alt)]">
                <div>
                  <h4 className="text-xs font-bold text-[var(--admin-text)]">
                    {isBn ? 'নোটিফিকেশন' : 'Notifications'}
                  </h4>
                  <p className="text-[10px] text-[var(--admin-text-muted)]">
                    {isBn ? `${unreadCount} টি অপঠিত` : `${unreadCount} unread`}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => notificationService.markAllRead()}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-[var(--admin-accent)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                  >
                    <CheckCheck className="w-3 h-3" />
                    <span>{isBn ? 'সব পঠিত' : 'Mark all read'}</span>
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[var(--admin-border)]">
                {recentNotifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো নোটিফিকেশন নেই।' : 'No notifications yet.'}
                  </div>
                ) : (
                  recentNotifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        notificationService.markRead(item.id);
                        if (item.actionUrl) {
                          handleNavigateClean(item.actionUrl);
                        }
                      }}
                      className={`px-4 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors hover:bg-[var(--admin-surface-alt)] ${
                        !item.isRead ? 'bg-[var(--admin-soft-bg)]/35' : ''
                      }`}
                    >
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          !item.isRead ? 'bg-[#0F2342]' : 'bg-[var(--admin-border)]'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--admin-text)] truncate">{item.title}</span>
                          <span className="text-[10px] text-[var(--admin-text-muted)] uppercase shrink-0">
                            {item.module}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--admin-text-muted)] line-clamp-2 mt-0.5">{item.message}</p>
                        <div className="flex items-center gap-1 text-[10px] text-[var(--admin-text-muted)] mt-1">
                          <Clock className="w-2.5 h-2.5" />
                          <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
                <button
                  type="button"
                  onClick={() => {
                    setIsBellPopoverOpen(false);
                    onOpenNotifications();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isBn ? 'সব নোটিফিকেশন দেখুন' : 'See All'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Language Switcher */}
        <button
          type="button"
          onClick={onToggleLanguage}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[11px] font-bold text-[var(--admin-text)] transition-colors cursor-pointer"
          title={isBn ? 'ভাষা পরিবর্তন করুন' : 'Switch Language'}
        >
          <Globe className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
          <span>{isBn ? 'বাংলা' : 'EN'}</span>
        </button>

        {/* User Profile Dropdown */}
        <div className="relative ml-0.5" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              const next = !isUserMenuOpen;
              closeAllMenus();
              setIsUserMenuOpen(next);
            }}
            className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-[var(--admin-surface-alt)] transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-[#0F2342] flex items-center justify-center text-xs font-bold text-white keep-white">
              {userName.slice(0, 1).toUpperCase()}
            </div>
            <div className="hidden xl:block text-left text-xs">
              <div className="font-semibold text-[var(--admin-text)] leading-tight">{userName}</div>
              <div className="text-[10px] text-[var(--admin-accent)] font-semibold">{userRole}</div>
            </div>
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm p-1.5 z-50">
              <div className="px-3 py-2.5 border-b border-[var(--admin-border)] space-y-0.5">
                <div className="text-xs font-bold text-[var(--admin-text)]">{userName}</div>
                {userEmail && (
                  <div className="text-[10px] text-[var(--admin-text-muted)] truncate">{userEmail}</div>
                )}
                <div className="text-[11px] text-[var(--admin-accent)] font-bold">{userRole}</div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => handleNavigateClean('general_settings')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-xl text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors text-left cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                  <span>{isBn ? 'সিস্টেম সেটিংস' : 'System Settings'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigateClean('roles_permissions')}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-xl text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors text-left cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                  <span>{isBn ? 'রোল ও পারমিশন' : 'Roles & Permissions'}</span>
                </button>
              </div>
              <div className="border-t border-[var(--admin-border)] pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-xl text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors text-left font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isBn ? 'লগআউট' : 'Logout'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
