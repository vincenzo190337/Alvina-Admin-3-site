/**
 * ALVINA ERP - MASTER ADMIN LAYOUT
 * Coordinates Sidebar (Auto-Hide, Click-to-Pin, Always Expanded, Compact Mode),
 * Header, Global Search, Navy+Black+White Theme Tokens, Demo Mode Sandbox Banner,
 * Closeable Page Header, and Breadcrumbs.
 */

import React, { useState, useEffect } from 'react';
import { X, FlaskConical, RotateCcw } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { GlobalSearch } from './GlobalSearch';
import { CustomizeAppearanceDrawer } from '../components/CustomizeAppearanceDrawer';
import { Store as StoreType, Language, Product, Order, Customer, StaffMember, SidebarMode, AdminThemeMode, AppearanceSettings } from '../types';
import { getBreadcrumbMeta, resolveCanonicalPageId } from '../app/navigation';
import { UserRole } from '../services/permissions/permissionsService';
import { DEFAULT_APPEARANCE_SETTINGS } from '../utils/appearanceTheme';

interface AdminLayoutProps {
  currentPage: string;
  onNavigate: (pageId: string) => void;
  lang: Language;
  onToggleLanguage: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  adminThemeMode: AdminThemeMode;
  onChangeAdminThemeMode: (mode: AdminThemeMode) => void;
  userName: string;
  userEmail?: string;
  userRole?: UserRole | string;
  onLogout: () => void;
  stores?: StoreType[];
  currentStoreId?: string;
  onSwitchStore?: (storeId: string) => void;
  onOpenWhatsApp?: () => void;
  onOpenPublicWebsite?: () => void;
  products: Product[];
  orders: Order[];
  customers?: Customer[];
  staff?: StaffMember[];
  pendingOrdersCount?: number;
  pendingApprovalsCount?: number;
  unreadNotificationsCount?: number;
  staffAllowedPages?: string[];
  staffGrantedPermissions?: string[];
  brandName?: string;
  demoMode?: boolean;
  onToggleDemoMode?: (enabled?: boolean) => void;
  onResetDemoData?: () => void;
  appearance?: AppearanceSettings;
  onChangeAppearance?: (next: AppearanceSettings) => void;
  onResetAppearance?: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentPage,
  onNavigate,
  lang,
  onToggleLanguage,
  isDarkMode,
  onToggleDarkMode,
  adminThemeMode,
  onChangeAdminThemeMode,
  userName,
  userEmail,
  userRole = 'Admin',
  onLogout,
  stores = [],
  currentStoreId,
  onSwitchStore,
  onOpenWhatsApp,
  onOpenPublicWebsite,
  products,
  orders,
  customers = [],
  staff = [],
  pendingOrdersCount = 0,
  pendingApprovalsCount = 0,
  unreadNotificationsCount = 0,
  staffAllowedPages,
  staffGrantedPermissions,
  brandName = 'ALVINA',
  demoMode = false,
  onToggleDemoMode,
  onResetDemoData,
  appearance = DEFAULT_APPEARANCE_SETTINGS,
  onChangeAppearance,
  onResetAppearance,
  children,
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAppearanceDrawerOpen, setIsAppearanceDrawerOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>(() => {
    try {
      const saved = localStorage.getItem('alvina_sidebar_mode') as SidebarMode | null;
      return saved || 'auto-hide';
    } catch {
      return 'auto-hide';
    }
  });

  const [isSidebarPinned, setIsSidebarPinned] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('alvina_sidebar_pinned');
      return saved !== null ? saved === 'true' : false;
    } catch {
      return false;
    }
  });
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    const syncSidebarPrefs = () => {
      try {
        const nextMode = (localStorage.getItem('alvina_sidebar_mode') as SidebarMode | null) || 'auto-hide';
        const nextPin = localStorage.getItem('alvina_sidebar_pinned') === 'true';
        setSidebarMode(nextMode);
        setIsSidebarPinned(nextPin);
      } catch {}
    };
    window.addEventListener('alvina:sidebar-prefs-changed', syncSidebarPrefs);
    return () => window.removeEventListener('alvina:sidebar-prefs-changed', syncSidebarPrefs);
  }, []);

  const handleChangeSidebarMode = (mode: SidebarMode) => {
    setSidebarMode(mode);
    localStorage.setItem('alvina_sidebar_mode', mode);
    if (mode === 'always-expanded') {
      setIsSidebarPinned(true);
      localStorage.setItem('alvina_sidebar_pinned', 'true');
    } else if (mode === 'compact' || mode === 'auto-hide') {
      setIsSidebarPinned(false);
      setIsSidebarHovered(false);
      localStorage.setItem('alvina_sidebar_pinned', 'false');
    }
  };

  const handleTogglePin = () => {
    setIsSidebarPinned((prev) => {
      const next = !prev;
      localStorage.setItem('alvina_sidebar_pinned', String(next));
      if (!next) setIsSidebarHovered(false);
      return next;
    });
  };

  const handleHeaderMenuClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      handleTogglePin();
    } else {
      setIsSidebarOpen((prev) => !prev);
    }
  };

  const isExpanded =
    sidebarMode === 'always-expanded' ||
    isSidebarPinned ||
    (sidebarMode === 'auto-hide' && isSidebarHovered);

  const canonicalPage = resolveCanonicalPageId(currentPage);
  const {
    hubTitle: currentHubTitle,
    pageTitle: currentPageTitle,
    groupTitle: currentGroupTitle,
  } = getBreadcrumbMeta(currentPage, lang);
  const storeCustomVars: React.CSSProperties = {
    backgroundColor: 'var(--admin-bg, #FAFAFA)',
  } as React.CSSProperties;

  useEffect(() => {
    if (currentPageTitle) {
      document.title = `${currentPageTitle} — ${brandName || 'ALVINA'}`;
    }
  }, [currentPageTitle, brandName]);

  return (
    <div
      className="alvina-admin-root min-h-screen text-[var(--admin-text)] flex"
      style={storeCustomVars}
    >
      {/* Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={onNavigate}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isPinned={isSidebarPinned}
        onTogglePin={handleTogglePin}
        isHovered={isSidebarHovered}
        onHoverChange={setIsSidebarHovered}
        sidebarMode={sidebarMode}
        onChangeSidebarMode={handleChangeSidebarMode}
        pendingOrdersCount={pendingOrdersCount}
        pendingApprovalsCount={pendingApprovalsCount}
        unreadNotificationsCount={unreadNotificationsCount}
        lang={lang}
        userRole={userRole}
        staffAllowedPages={staffAllowedPages}
        staffGrantedPermissions={staffGrantedPermissions}
        brandName={brandName}
        showSectionLabels={appearance.sidebarSectionLabels}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ease-out ${
          isExpanded ? 'lg:pl-72' : sidebarMode === 'compact' ? 'lg:pl-14' : 'lg:pl-16'
        }`}
      >
        {/* Global Header */}
        <Header
          onToggleSidebar={handleHeaderMenuClick}
          isSidebarExpanded={isExpanded}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenNotifications={() => onNavigate('notification_center')}
          onOpenPublicWebsite={onOpenPublicWebsite}
          lang={lang}
          onToggleLanguage={onToggleLanguage}
          isDarkMode={isDarkMode}
          onToggleDarkMode={onToggleDarkMode}
          adminThemeMode={adminThemeMode}
          onChangeAdminThemeMode={onChangeAdminThemeMode}
          isAppearanceDrawerOpen={isAppearanceDrawerOpen}
          onToggleAppearanceDrawer={() => setIsAppearanceDrawerOpen((prev) => !prev)}
          onOpenWhatsApp={onOpenWhatsApp}
          stores={stores}
          currentStoreId={currentStoreId}
          onSwitchStore={onSwitchStore}
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
          onLogout={onLogout}
          onNavigate={onNavigate}
          demoMode={demoMode}
          onToggleDemoMode={onToggleDemoMode}
          onResetDemoData={onResetDemoData}
        />

        {/* Isolated Demo Mode Sandbox Banner */}
        {demoMode && (
          <div className="px-4 sm:px-6 py-2 bg-[var(--admin-warning-bg)] border-b border-[var(--admin-warning-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--admin-warning-text)]">
            <div className="flex items-center gap-2 font-semibold">
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span>
                DEMO MODE ACTIVE — You are browsing an isolated sample dataset. Real database & production records are completely untouched.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {onResetDemoData && (
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-warning-border)] text-[11px] font-bold text-[var(--admin-warning-text)] hover:opacity-85 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Demo Data</span>
                </button>
              )}
              {onToggleDemoMode && (
                <button
                  type="button"
                  onClick={() => onToggleDemoMode(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-bold cursor-pointer"
                >
                  <span>Exit Demo</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Breadcrumb Bar + Close Page Action */}
        {(currentHubTitle || currentPageTitle) && (
          <div
            style={{ backgroundColor: 'var(--admin-surface, #FFFFFF)' }}
            className="px-3 sm:px-4 py-1.5 border-b border-[var(--admin-border)] flex items-center justify-between gap-3 text-[11px]"
          >
            <div className="flex items-center gap-2 text-[var(--admin-text-muted)] min-w-0">
              {currentHubTitle !== currentPageTitle && (
                <>
                  <span className="font-medium truncate">{currentHubTitle}</span>
                  <span aria-hidden="true">/</span>
                </>
              )}
              {currentGroupTitle && (
                <>
                  <span className="font-medium text-[var(--admin-text-muted)] truncate">
                    {currentGroupTitle}
                  </span>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <span className="text-[var(--admin-accent)] font-bold truncate">{currentPageTitle}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-[11px] text-[var(--admin-text-muted)] hidden sm:block">
                {new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
              {canonicalPage !== 'dashboard' && (
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer"
                  title={lang === 'bn' ? 'ড্যাশবোর্ডে ফিরে যান' : 'Close page to Dashboard'}
                >
                  <X className="w-3 h-3" />
                  <span>{lang === 'bn' ? 'বন্ধ করুন' : 'Close'}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Page Content Viewport */}
        <main className="flex-1 p-2.5 sm:p-3.5 w-full max-w-full">
          {children}
        </main>
      </div>

      {/* Global Command Palette / Search Modal */}
      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={onNavigate}
        products={products}
        orders={orders}
        customers={customers}
        staff={staff}
        lang={lang}
      />

      {/* Right-Side Appearance Drawer — zero blur & zero dimming over rest of page */}
      <CustomizeAppearanceDrawer
        isOpen={isAppearanceDrawerOpen}
        onClose={() => setIsAppearanceDrawerOpen(false)}
        settings={appearance}
        onUpdate={(next) => {
          onChangeAppearance?.(next);
        }}
        onReset={() => {
          onResetAppearance?.();
        }}
        lang={lang}
      />
    </div>
  );
};
