/**
 * ALVINA ERP - MASTER SIDEBAR WITH AUTO-HIDE, STRICT ACCORDION, SUB-GROUP LABELS & STANDALONE ITEMS
 * Supports: 15 Main Menus, Menu 5 Visual Sub-groups, Standalone Notifications Item, and Legacy Route Alias Highlight.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  LayoutGrid,
  ShoppingCart,
  ShoppingBag,
  Store,
  Package,
  PackageCheck,
  Truck,
  Users,
  UsersRound,
  UserCheck,
  UserPlus,
  Globe,
  PanelsTopLeft,
  PanelTop,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Shield,
  Settings,
  ChevronDown,
  ChevronRight,
  Search,
  Pin,
  PinOff,
  X,
  Sparkles,
  Layers,
  SlidersHorizontal,
  Sliders,
  Check,
  Bell,
  BarChart3,
  BarChart2,
  ChartNoAxesCombined,
  Megaphone,
  Plug,
  Wallet,
  TrendingUp,
  TrendingDown,
  Activity,
  MessageSquare,
  Mail,
  Star,
  Image,
  FolderOpen,
  FileText,
  FilePlus,
  Files,
  FileCode,
  FileSpreadsheet,
  FileBarChart,
  Send,
  ListOrdered,
  PlusCircle,
  PlusSquare,
  Plus,
  Repeat2,
  Clock,
  Share2,
  Bike,
  Trash2,
  History,
  Monitor,
  ScanBarcode,
  Receipt,
  KeyRound,
  Key,
  Banknote,
  Undo2,
  Tags,
  Award,
  Ruler,
  Boxes,
  BookOpen,
  BookText,
  AlertTriangle,
  AlertOctagon,
  ArrowLeftRight,
  ArrowUpDown,
  Wrench,
  Warehouse,
  Building2,
  Building,
  ClipboardList,
  Gauge,
  MapPin,
  RotateCcw,
  Coins,
  FolderKanban,
  PieChart,
  StickyNote,
  Percent,
  GitBranch,
  Upload,
  LayoutTemplate,
  PenTool,
  LineChart,
  Ticket,
  Scale,
  HandCoins,
  Landmark,
  CalendarCheck,
  CalendarOff,
  BadgeDollarSign,
  Target,
  ScrollText,
  Terminal,
  GitCommitHorizontal,
  Printer,
  DatabaseBackup,
  Cpu,
  Heart,
  TicketPercent,
  PencilRuler,
  Palette,
  Images,
  Folder,
  MessagesSquare,
  Workflow,
  FormInput,
  CalendarDays,
  FileChartColumn,
  ListTree,
  NotebookPen,
  ReceiptText,
  ChartColumnIncreasing,
  UserSearch,
  ClipboardCheck,
  CalendarX,
  GraduationCap,
  UserRound,
  UserMinus,
  ChartColumn,
  Webhook,
  AlertCircle,
  RefreshCw,
  Database,
  Languages,
} from 'lucide-react';
import { MAIN_MENUS, MainMenuDefinition, resolveCanonicalPageId } from '../app/navigation';
import {
  WEBSITE_GROUPS,
  WebsiteGroupId,
  getWebsiteGroupForPage,
  isWebsiteGroupRoute,
} from '../app/websiteNavigation';
import {
  PRODUCTS_INVENTORY_GROUPS,
  ProductInventoryGroupId,
  getProductsInventoryGroupForPage,
} from '../app/productsInventoryNavigation';
import { Language, SidebarMode } from '../types';
import { AppModule, permissionService, UserRole } from '../services/permissions/permissionsService';

const LUCIDE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  LayoutGrid,
  ShoppingCart,
  ShoppingBag,
  Store,
  Package,
  PackageCheck,
  Truck,
  Users,
  UsersRound,
  UserCheck,
  UserPlus,
  Globe,
  PanelsTopLeft,
  PanelTop,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Shield,
  Settings,
  Sparkles,
  Layers,
  SlidersHorizontal,
  Sliders,
  Search,
  Bell,
  BarChart3,
  BarChart2,
  ChartNoAxesCombined,
  Megaphone,
  Plug,
  Wallet,
  TrendingUp,
  TrendingDown,
  Activity,
  MessageSquare,
  Mail,
  Star,
  Image,
  FolderOpen,
  FileText,
  FilePlus,
  Files,
  FileCode,
  FileSpreadsheet,
  FileBarChart,
  Send,
  ListOrdered,
  PlusCircle,
  PlusSquare,
  Plus,
  Repeat2,
  Clock,
  Share2,
  Bike,
  Trash2,
  History,
  Monitor,
  ScanBarcode,
  Receipt,
  KeyRound,
  Key,
  Banknote,
  Undo2,
  Tags,
  Award,
  Ruler,
  Boxes,
  BookOpen,
  BookText,
  AlertTriangle,
  AlertOctagon,
  ArrowLeftRight,
  ArrowUpDown,
  Wrench,
  Warehouse,
  Building2,
  Building,
  ClipboardList,
  Gauge,
  MapPin,
  RotateCcw,
  Coins,
  FolderKanban,
  PieChart,
  StickyNote,
  Percent,
  GitBranch,
  Upload,
  LayoutTemplate,
  PenTool,
  LineChart,
  Ticket,
  Scale,
  HandCoins,
  Landmark,
  CalendarCheck,
  CalendarOff,
  BadgeDollarSign,
  Target,
  ScrollText,
  Terminal,
  GitCommitHorizontal,
  Printer,
  DatabaseBackup,
  Database,
  Languages,
  Cpu,
  Heart,
  TicketPercent,
  PencilRuler,
  Palette,
  Images,
  Folder,
  MessagesSquare,
  Workflow,
  FormInput,
  CalendarDays,
  FileChartColumn,
  ListTree,
  NotebookPen,
  ReceiptText,
  ChartColumnIncreasing,
  UserSearch,
  ClipboardCheck,
  CalendarX,
  GraduationCap,
  UserRound,
  UserMinus,
  ChartColumn,
  Webhook,
  AlertCircle,
  RefreshCw,
};

interface SidebarProps {
  currentPage: string;
  onNavigate: (pageId: string) => void;
  isOpen: boolean;
  onClose: () => void;
  isPinned: boolean;
  onTogglePin: () => void;
  isHovered: boolean;
  onHoverChange: (hovered: boolean) => void;
  sidebarMode: SidebarMode;
  onChangeSidebarMode: (mode: SidebarMode) => void;
  pendingOrdersCount?: number;
  pendingApprovalsCount?: number;
  unreadNotificationsCount?: number;
  lang?: Language;
  userRole?: UserRole | string;
  staffAllowedPages?: string[];
  staffGrantedPermissions?: string[];
  brandName?: string;
  showSectionLabels?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  isOpen,
  onClose,
  isPinned,
  onTogglePin,
  isHovered,
  onHoverChange,
  sidebarMode,
  onChangeSidebarMode,
  pendingOrdersCount = 0,
  pendingApprovalsCount = 0,
  unreadNotificationsCount = 0,
  lang = 'en',
  userRole = 'Admin',
  staffAllowedPages,
  staffGrantedPermissions,
  brandName = 'ALVINA',
  showSectionLabels = false,
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [animatingHub, setAnimatingHub] = useState<{ id: string; key: number } | null>(null);
  const [animatingPage, setAnimatingPage] = useState<{ id: string; key: number } | null>(null);

  const canonicalPage = resolveCanonicalPageId(currentPage);

  // Strict Accordion: single activeHubId only
  const [activeHubId, setActiveHubId] = useState<string | null>(() => {
    if (isWebsiteGroupRoute(currentPage) || getWebsiteGroupForPage(currentPage) || getWebsiteGroupForPage(canonicalPage)) {
      return 'website';
    }
    const currentHub = MAIN_MENUS.find((h) => h.pages.some((p) => p.id === canonicalPage || p.id === currentPage));
    return currentHub ? currentHub.id : 'overview';
  });

  const [activeWebsiteGroupId, setActiveWebsiteGroupId] = useState<WebsiteGroupId | null>(() => {
    const grp = getWebsiteGroupForPage(currentPage) || getWebsiteGroupForPage(canonicalPage);
    return grp ? grp.groupId : 'overview';
  });

  const [expandedProductGroups, setExpandedProductGroups] = useState<
    Record<ProductInventoryGroupId, boolean>
  >(() => {
    const activePiGrp =
      getProductsInventoryGroupForPage(currentPage) ||
      getProductsInventoryGroupForPage(canonicalPage);
    try {
      const saved = localStorage.getItem('alvina_sidebar_pi_groups_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<ProductInventoryGroupId, boolean>>;
        return {
          'products.group':
            activePiGrp?.groupId === 'products.group' ? true : Boolean(parsed['products.group'] ?? true),
          'inventory.group':
            activePiGrp?.groupId === 'inventory.group' ? true : Boolean(parsed['inventory.group'] ?? false),
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      'products.group': activePiGrp ? activePiGrp.groupId === 'products.group' : true,
      'inventory.group': activePiGrp ? activePiGrp.groupId === 'inventory.group' : false,
    };
  });

  const toggleProductInventoryGroup = (groupId: ProductInventoryGroupId) => {
    setExpandedProductGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      try {
        localStorage.setItem('alvina_sidebar_pi_groups_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefsRef = useRef<HTMLDivElement>(null);

  const triggerNavSlide = (kind: 'hub' | 'page', id: string) => {
    if (animTimerRef.current) {
      clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
    const tick = Date.now();
    if (kind === 'hub') {
      setAnimatingHub(null);
      requestAnimationFrame(() => setAnimatingHub({ id, key: tick }));
    } else {
      setAnimatingPage(null);
      requestAnimationFrame(() => setAnimatingPage({ id, key: tick }));
    }
    animTimerRef.current = setTimeout(() => {
      setAnimatingHub(null);
      setAnimatingPage(null);
      animTimerRef.current = null;
    }, 360);
  };

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const websiteGrp = getWebsiteGroupForPage(currentPage) || getWebsiteGroupForPage(canonicalPage);
    if (websiteGrp) {
      if (activeHubId !== 'website') setActiveHubId('website');
      if (activeWebsiteGroupId !== websiteGrp.groupId) setActiveWebsiteGroupId(websiteGrp.groupId);
      return;
    }
    const piGrp =
      getProductsInventoryGroupForPage(currentPage) ||
      getProductsInventoryGroupForPage(canonicalPage);
    if (piGrp) {
      if (activeHubId !== 'products') setActiveHubId('products');
      setExpandedProductGroups((prev) => {
        if (prev[piGrp.groupId]) return prev;
        const next = { ...prev, [piGrp.groupId]: true };
        try {
          localStorage.setItem('alvina_sidebar_pi_groups_v1', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
      return;
    }
    const parentHub = MAIN_MENUS.find((h) => h.pages.some((p) => p.id === canonicalPage || p.id === currentPage));
    if (parentHub && !parentHub.isStandalone && parentHub.id !== activeHubId) {
      setActiveHubId(parentHub.id);
    }
  }, [canonicalPage, currentPage]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPrefsOpen) setIsPrefsOpen(false);
        if (isOpen) onClose();
      }
    };
    const handleOutsideClick = (e: MouseEvent) => {
      if (isPrefsOpen && prefsRef.current && !prefsRef.current.contains(e.target as Node)) {
        setIsPrefsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, isPrefsOpen, onClose]);

  const isBn = lang === 'bn';

  const isAlwaysExpanded = sidebarMode === 'always-expanded';
  const isCompactMode = sidebarMode === 'compact';
  const isExpanded =
    isOpen ||
    isAlwaysExpanded ||
    isPinned ||
    (sidebarMode === 'auto-hide' && isHovered);

  const toggleHub = (hubId: string) => {
    setActiveHubId((prev) => (prev === hubId ? null : hubId));
  };

  const handleMouseEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (sidebarMode === 'auto-hide' && !isPinned) {
      onHoverChange(true);
    }
  };

  const handleMouseLeave = () => {
    if (isSearchFocused || isPrefsOpen) return;
    if (sidebarMode === 'auto-hide' && !isPinned) {
      leaveTimerRef.current = setTimeout(() => {
        onHoverChange(false);
      }, 280);
    }
  };

  const getMenuIcon = (iconName: string, colorClass: string, sizeClass: string = 'w-4 h-4') => {
    const IconComp = LUCIDE_ICON_MAP[iconName] || Settings;
    return <IconComp className={`${sizeClass} ${colorClass} shrink-0`} />;
  };

  const isPageInHub = (hub: MainMenuDefinition) => {
    if (hub.id === 'website' && (isWebsiteGroupRoute(currentPage) || Boolean(getWebsiteGroupForPage(currentPage)))) {
      return true;
    }
    return hub.pages.some((p) => p.id === canonicalPage || p.id === currentPage);
  };

  const filterText = searchFilter.trim().toLowerCase();

  const sidebarModes: { id: SidebarMode; labelEn: string; labelBn: string; descEn: string; descBn: string }[] = [
    { id: 'auto-hide', labelEn: 'Auto Hide', labelBn: 'অটো হাইড', descEn: 'Expands on hover', descBn: 'হোভার করলে বড় হবে' },
    { id: 'always-expanded', labelEn: 'Always Expanded', labelBn: 'সবসময় প্রসারিত', descEn: 'Full width locked', descBn: 'সবসময় সম্পূর্ণ খোলা থাকবে' },
    { id: 'click-to-pin', labelEn: 'Click to Pin', labelBn: 'ক্লিক টু পিন', descEn: 'Toggle via header or pin', descBn: 'পিন বাটন দিয়ে খোলা ও বন্ধ' },
    { id: 'compact', labelEn: 'Compact Mode', labelBn: 'কম্প্যাক্ট মোড', descEn: 'Minimal icon rail', descBn: 'শুধুমাত্র আইকন দেখাবে' },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={{ backgroundColor: 'var(--admin-sidebar, #FFFFFF)' }}
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-[var(--admin-border)] text-[var(--admin-text)] transition-all duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${isExpanded ? 'w-72' : isCompactMode ? 'w-14' : 'w-16'}`}
      >
        {/* Brand Header (Strictly ALVINA) */}
        <div
          style={{ backgroundColor: 'var(--admin-sidebar, #FFFFFF)' }}
          className="h-16 flex items-center justify-between px-3.5 border-b border-[var(--admin-border)] shrink-0"
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                onNavigate('dashboard');
              }}
              className="w-8 h-8 rounded-lg bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F2342]"
              title="ALVINA"
            >
              <Sparkles className="w-4 h-4 text-white keep-white" />
            </button>
            {isExpanded && (
              <div className="overflow-hidden">
                <h1 className="text-sm font-extrabold tracking-widest text-[var(--admin-text)] uppercase truncate">
                  {brandName || 'ALVINA'}
                </h1>
              </div>
            )}
          </div>

          {isExpanded && sidebarMode !== 'always-expanded' && (
            <button
              type="button"
              onClick={onTogglePin}
              className="hidden lg:flex p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F2342]"
              title={isPinned ? 'Unpin Sidebar (Auto-Hide)' : 'Pin Sidebar Open'}
              aria-label={isPinned ? 'Unpin Sidebar' : 'Pin Sidebar'}
            >
              {isPinned ? <PinOff className="w-4 h-4 text-[var(--admin-accent)]" /> : <Pin className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
            aria-label="Close Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Search inside Sidebar */}
        {isExpanded && (
          <div
            style={{ backgroundColor: 'var(--admin-sidebar, #FFFFFF)' }}
            className="p-3 border-b border-[var(--admin-border)] shrink-0"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
              <input
                type="text"
                value={searchFilter}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={isBn ? 'মেনু বা পেজ খুঁজুন...' : 'Filter 16 menus & routes...'}
                className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl pl-9 pr-7 py-1.5 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#0F2342]"
              />
              {searchFilter && (
                <button
                  type="button"
                  onClick={() => setSearchFilter('')}
                  className="absolute right-2.5 top-2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scrollable 15-Menu Navigation */}
        <nav
          style={{ backgroundColor: 'var(--admin-sidebar, #FFFFFF)' }}
          className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-1.5 custom-scrollbar"
        >
          {(showSectionLabels && isExpanded && !filterText
            ? [
                {
                  sectionLabelEn: 'Operations',
                  sectionLabelBn: 'অপারেশনস',
                  hubs: ['overview', 'orders', 'sales-pos', 'products', 'delivery']
                    .map((id) => MAIN_MENUS.find((h) => h.id === id))
                    .filter((h): h is MainMenuDefinition => Boolean(h)),
                },
                {
                  sectionLabelEn: 'Growth',
                  sectionLabelBn: 'গ্রোথ',
                  hubs: ['website', 'dress', 'skincare', 'beauty-parlour', 'customers', 'landing-pages', 'marketing']
                    .map((id) => MAIN_MENUS.find((h) => h.id === id))
                    .filter((h): h is MainMenuDefinition => Boolean(h)),
                },
                {
                  sectionLabelEn: 'Business Control',
                  sectionLabelBn: 'বিজনেস কন্ট্রোল',
                  hubs: ['payments', 'hr-staff', 'reports', 'notifications', 'integrations', 'settings']
                    .map((id) => MAIN_MENUS.find((h) => h.id === id))
                    .filter((h): h is MainMenuDefinition => Boolean(h)),
                },
              ].flatMap((group) => [
                { __sectionHeader: isBn ? group.sectionLabelBn : group.sectionLabelEn, key: group.sectionLabelEn } as const,
                ...group.hubs,
              ])
            : MAIN_MENUS
          ).map((entry) => {
            if ('__sectionHeader' in entry) {
              return (
                <div
                  key={`sec-${entry.key}`}
                  className="px-2 pt-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]"
                >
                  {entry.__sectionHeader}
                </div>
              );
            }
            const hub = entry;
            const moduleKey = hub.id as AppModule;
            if (!permissionService.canAccessModule(userRole, moduleKey)) return null;

            const accessiblePages = hub.pages.filter((p) => {
              if (!permissionService.canAccessPage(userRole, p.id, staffAllowedPages)) return false;
              if (hub.id === 'customers') {
                return permissionService.hasCrmPagePermission(userRole, p.id, staffGrantedPermissions);
              }
              if (hub.id === 'landing-pages') {
                return permissionService.hasLandingPagePermission(userRole, p.id, staffGrantedPermissions);
              }
              if (hub.id === 'marketing') {
                return permissionService.hasMarketingPagePermission(userRole, p.id, staffGrantedPermissions);
              }
              if (hub.id === 'beauty-parlour') {
                return permissionService.hasBeautyPagePermission(userRole, p.id, staffGrantedPermissions);
              }
              return true;
            });
            if (accessiblePages.length === 0) return null;

            const filteredPages = accessiblePages.filter((p) => {
              if (!filterText) return true;
              return (
                p.titleEn.toLowerCase().includes(filterText) ||
                p.titleBn.toLowerCase().includes(filterText) ||
                hub.titleEn.toLowerCase().includes(filterText) ||
                hub.titleBn.toLowerCase().includes(filterText) ||
                (p.groupEn && p.groupEn.toLowerCase().includes(filterText)) ||
                (p.keywords && p.keywords.some((k) => k.includes(filterText)))
              );
            });

            if (filterText && filteredPages.length === 0) return null;

            const isCurrentInHub = isPageInHub(hub);
            const isHubAnimating = animatingHub?.id === hub.id;

            // Standalone Item (Menu 13: Notifications - opens Notification Center directly)
            if (hub.isStandalone) {
              const targetPageId = hub.standalonePageId || hub.pages[0].id;
              return (
                <button
                  key={hub.id}
                  type="button"
                  data-nav-item="main-menu"
                  data-nav-active={isCurrentInHub ? 'true' : 'false'}
                  onClick={() => {
                    triggerNavSlide('hub', hub.id);
                    window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                    onNavigate(targetPageId);
                    if (window.innerWidth < 1024) onClose();
                  }}
                  className={`alvina-nav-btn-surface w-full flex items-center ${isExpanded ? 'justify-between px-3 py-2.5' : 'justify-center px-2 py-2'} rounded-xl border text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F472B6] ${
                    isHubAnimating ? 'alvina-nav-slide-right' : ''
                  }`}
                  title={isBn ? hub.titleBn : hub.titleEn}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="shrink-0">
                      {getMenuIcon(hub.iconName, isCurrentInHub ? '' : 'text-[var(--admin-text-muted)]')}
                    </div>
                    {isExpanded && (
                      <span className="truncate text-left text-[11px] tracking-wide uppercase">
                        {isBn ? hub.titleBn : hub.titleEn}
                      </span>
                    )}
                  </div>
                  {isExpanded && unreadNotificationsCount > 0 && (
                    <span className="alvina-nav-badge px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
              );
            }

            const isHubExpanded = filterText ? true : activeHubId === hub.id;

            return (
              <div
                key={hub.id}
                className="rounded-xl overflow-hidden border border-[var(--admin-border)] bg-[var(--admin-surface)] transition-colors"
              >
                <button
                  type="button"
                  data-nav-item="main-menu"
                  data-nav-active={isCurrentInHub ? 'true' : 'false'}
                  aria-expanded={isHubExpanded}
                  onClick={() => {
                    triggerNavSlide('hub', hub.id);
                    if (!isExpanded && sidebarMode === 'click-to-pin') {
                      onTogglePin();
                    }
                    if (hub.id === 'overview') {
                      if (canonicalPage !== 'dashboard') {
                        setActiveHubId('overview');
                        window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                        onNavigate('dashboard');
                        if (window.innerWidth < 1024) onClose();
                      } else {
                        toggleHub('overview');
                      }
                    } else {
                      toggleHub(hub.id);
                    }
                  }}
                  className={`alvina-nav-btn w-full flex items-center ${isExpanded ? 'justify-between px-3 py-2.5' : 'justify-center px-2 py-2'} text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F472B6] ${
                    isHubAnimating ? 'alvina-nav-slide-right' : ''
                  }`}
                  title={isBn ? hub.titleBn : hub.titleEn}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="shrink-0">
                      {getMenuIcon(hub.iconName, isCurrentInHub ? '' : 'text-[var(--admin-text-muted)]')}
                    </div>
                    {isExpanded && (
                      <span className="truncate text-left text-[11px] tracking-wide uppercase">
                        {isBn ? hub.titleBn : hub.titleEn}
                      </span>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hub.id === 'orders' && pendingOrdersCount > 0 && (
                        <span className="alvina-nav-badge px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]">
                          {pendingOrdersCount}
                        </span>
                      )}
                      {hub.id === 'hr-staff' && pendingApprovalsCount > 0 && (
                        <span className="alvina-nav-badge px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]">
                          {pendingApprovalsCount}
                        </span>
                      )}
                      {isHubExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                      )}
                    </div>
                  )}
                </button>

                {isExpanded && isHubExpanded && hub.id === 'website' && (
                  <div
                    style={{ backgroundColor: 'var(--admin-surface, #FFFFFF)' }}
                    className="p-1.5 space-y-1 border-t border-[var(--admin-border)]"
                  >
                    {WEBSITE_GROUPS.map((grp) => {
                      const accessibleGroupItems = grp.items.filter((item) =>
                        permissionService.canAccessPage(userRole, item.id, staffAllowedPages)
                      );
                      if (accessibleGroupItems.length === 0) return null;

                      const matchingGroupItems = accessibleGroupItems.filter((item) => {
                        if (!filterText) return true;
                        return (
                          item.titleEn.toLowerCase().includes(filterText) ||
                          item.titleBn.toLowerCase().includes(filterText) ||
                          grp.titleEn.toLowerCase().includes(filterText) ||
                          grp.titleBn.toLowerCase().includes(filterText) ||
                          hub.titleEn.toLowerCase().includes(filterText) ||
                          hub.titleBn.toLowerCase().includes(filterText) ||
                          (item.keywords && item.keywords.some((k) => k.toLowerCase().includes(filterText)))
                        );
                      });

                      if (filterText && matchingGroupItems.length === 0) return null;

                      // Overview is a direct single menu item (no nested "Website Overview" child menu)
                      if (grp.groupId === 'overview') {
                        const overviewItem = matchingGroupItems[0] || accessibleGroupItems[0];
                        const isOverviewActive =
                          canonicalPage === overviewItem.id ||
                          currentPage === overviewItem.id ||
                          currentPage === grp.groupRouteId;
                        const isOverviewAnim = animatingPage?.id === overviewItem.id;
                        return (
                          <button
                            key={grp.groupId}
                            type="button"
                            data-nav-item="submenu"
                            data-nav-active={isOverviewActive ? 'true' : 'false'}
                            title={isBn ? grp.titleBn : grp.titleEn}
                            onClick={() => {
                              triggerNavSlide('page', overviewItem.id);
                              window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                              onNavigate(overviewItem.id);
                              if (window.innerWidth < 1024) onClose();
                            }}
                            className={`alvina-nav-btn w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] font-bold tracking-wide transition-colors text-left cursor-pointer border border-transparent ${
                              isOverviewAnim ? 'alvina-nav-slide-right' : ''
                            }`}
                          >
                            {getMenuIcon(
                              grp.iconName,
                              isOverviewActive ? '' : 'text-[var(--admin-text-muted)]',
                              'w-3.5 h-3.5'
                            )}
                            <span className="truncate">
                              {isBn ? grp.titleBn : grp.titleEn}
                            </span>
                          </button>
                        );
                      }

                      const currentWebsiteGrp = getWebsiteGroupForPage(currentPage) || getWebsiteGroupForPage(canonicalPage);
                      const isGroupCurrent = currentWebsiteGrp?.groupId === grp.groupId;
                      const isGroupExpanded = filterText ? true : activeWebsiteGroupId === grp.groupId;
                      const isGrpAnimating = animatingHub?.id === `wgrp-${grp.groupId}`;

                      return (
                        <div
                          key={grp.groupId}
                          className={`rounded-xl border transition-colors ${
                            isGroupCurrent
                              ? 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)]'
                              : 'border-transparent bg-transparent'
                          }`}
                        >
                          <button
                            type="button"
                            data-nav-item="website-group"
                            data-nav-active="false"
                            aria-expanded={isGroupExpanded}
                            onClick={() => {
                              triggerNavSlide('hub', `wgrp-${grp.groupId}`);
                              setActiveWebsiteGroupId((prev) =>
                                prev === grp.groupId ? null : grp.groupId
                              );
                            }}
                            title={isBn ? grp.titleBn : grp.titleEn}
                            className={`alvina-nav-btn w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-bold tracking-wide transition-colors text-left cursor-pointer border border-transparent ${
                              isGrpAnimating ? 'alvina-nav-slide-right' : ''
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {getMenuIcon(
                                grp.iconName,
                                isGroupCurrent ? 'text-[var(--admin-text)]' : 'text-[var(--admin-text-muted)]',
                                'w-3.5 h-3.5'
                              )}
                              <span className="truncate">
                                {isBn ? grp.titleBn : grp.titleEn}
                              </span>
                            </span>
                            {isGroupExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                            )}
                          </button>

                          {isGroupExpanded && (
                            <div className="pl-2.5 pr-1 pb-1 pt-0.5 space-y-0.5">
                              {matchingGroupItems.map((page) => {
                                const isActive = canonicalPage === page.id || currentPage === page.id;
                                const isSubAnimating = animatingPage?.id === page.id;
                                return (
                                  <button
                                    key={page.id}
                                    type="button"
                                    data-nav-item="submenu"
                                    data-nav-active={isActive ? 'true' : 'false'}
                                    title={isBn ? page.titleBn : page.titleEn}
                                    onClick={() => {
                                      triggerNavSlide('page', page.id);
                                      window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                                      onNavigate(page.id);
                                      if (window.innerWidth < 1024) onClose();
                                    }}
                                    className={`alvina-nav-btn w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer border border-transparent ${
                                      isSubAnimating ? 'alvina-nav-slide-right' : ''
                                    } ${
                                      isActive ? 'font-bold' : 'font-medium text-[var(--admin-text-muted)]'
                                    }`}
                                  >
                                    <span className="shrink-0">
                                      {getMenuIcon(
                                        page.iconName || 'Settings',
                                        isActive ? '' : 'text-[var(--admin-text-muted)]',
                                        'w-3.5 h-3.5'
                                      )}
                                    </span>
                                    <span className="truncate">
                                      {isBn ? page.titleBn : page.titleEn}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {isExpanded && isHubExpanded && hub.id === 'products' && (
                  <div
                    style={{ backgroundColor: 'var(--admin-surface, #FFFFFF)' }}
                    className="p-1.5 space-y-1 border-t border-[var(--admin-border)]"
                  >
                    {PRODUCTS_INVENTORY_GROUPS.map((grp) => {
                      const accessibleGroupItems = grp.items.filter((item) =>
                        permissionService.canAccessPage(userRole, item.id, staffAllowedPages)
                      );
                      if (accessibleGroupItems.length === 0) return null;

                      const matchingGroupItems = accessibleGroupItems.filter((item) => {
                        if (!filterText) return true;
                        return (
                          item.titleEn.toLowerCase().includes(filterText) ||
                          item.titleBn.toLowerCase().includes(filterText) ||
                          grp.titleEn.toLowerCase().includes(filterText) ||
                          grp.titleBn.toLowerCase().includes(filterText) ||
                          hub.titleEn.toLowerCase().includes(filterText) ||
                          hub.titleBn.toLowerCase().includes(filterText) ||
                          (item.keywords && item.keywords.some((k) => k.toLowerCase().includes(filterText)))
                        );
                      });

                      if (filterText && matchingGroupItems.length === 0) return null;

                      const currentPiGrp =
                        getProductsInventoryGroupForPage(currentPage) ||
                        getProductsInventoryGroupForPage(canonicalPage);
                      const isGroupCurrent = currentPiGrp?.groupId === grp.groupId;
                      const isGroupExpanded = filterText ? true : Boolean(expandedProductGroups[grp.groupId]);
                      const isGrpAnimating = animatingHub?.id === `pigrp-${grp.groupId}`;

                      return (
                        <div
                          key={grp.groupId}
                          className={`rounded-xl border transition-colors ${
                            isGroupCurrent
                              ? 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)]'
                              : 'border-transparent bg-transparent'
                          }`}
                        >
                          <button
                            type="button"
                            data-nav-item="products-group"
                            data-nav-active="false"
                            aria-expanded={isGroupExpanded}
                            onClick={() => {
                              triggerNavSlide('hub', `pigrp-${grp.groupId}`);
                              toggleProductInventoryGroup(grp.groupId);
                            }}
                            title={isBn ? grp.titleBn : grp.titleEn}
                            className={`alvina-nav-btn w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[11px] font-bold tracking-wide uppercase transition-colors text-left cursor-pointer border border-transparent focus-visible:outline-2 focus-visible:outline-[#F472B6] ${
                              isGrpAnimating ? 'alvina-nav-slide-right' : ''
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {getMenuIcon(
                                grp.iconName,
                                isGroupCurrent ? 'text-[var(--admin-text)]' : 'text-[var(--admin-text-muted)]',
                                'w-3.5 h-3.5'
                              )}
                              <span className="truncate">
                                {isBn ? grp.titleBn : grp.titleEn}
                              </span>
                            </span>
                            <ChevronRight
                              className={`w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0 transition-transform duration-200 ${
                                isGroupExpanded ? 'rotate-90' : 'rotate-0'
                              }`}
                            />
                          </button>

                          <div
                            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                              isGroupExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="pl-2.5 pr-1 pb-1 pt-0.5 space-y-0.5">
                                {matchingGroupItems.map((page) => {
                                  const isActive =
                                    canonicalPage === page.id ||
                                    currentPage === page.id ||
                                    currentPage === page.stableId;
                                  const isSubAnimating = animatingPage?.id === page.id;
                                  return (
                                    <button
                                      key={page.id}
                                      type="button"
                                      data-nav-item="submenu"
                                      data-nav-active={isActive ? 'true' : 'false'}
                                      title={isBn ? page.titleBn : page.titleEn}
                                      onClick={() => {
                                        triggerNavSlide('page', page.id);
                                        window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                                        onNavigate(page.id);
                                        if (window.innerWidth < 1024) onClose();
                                      }}
                                      className={`alvina-nav-btn w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer border border-transparent ${
                                        isSubAnimating ? 'alvina-nav-slide-right' : ''
                                      } ${
                                        isActive ? 'font-bold' : 'font-medium text-[var(--admin-text-muted)]'
                                      }`}
                                    >
                                      <span className="shrink-0">
                                        {getMenuIcon(
                                          page.iconName || 'Package',
                                          isActive ? '' : 'text-[var(--admin-text-muted)]',
                                          'w-3.5 h-3.5'
                                        )}
                                      </span>
                                      <span className="truncate">
                                        {isBn ? page.titleBn : page.titleEn}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {isExpanded && isHubExpanded && hub.id !== 'website' && hub.id !== 'products' && (
                  <div
                    style={{ backgroundColor: 'var(--admin-surface, #FFFFFF)' }}
                    className="p-1 space-y-0.5 border-t border-[var(--admin-border)]"
                  >
                    {(hub.id === 'overview'
                      ? filteredPages.filter((p) => p.id !== 'dashboard')
                      : filteredPages
                    ).map((page, idx, listArr) => {
                      const isActive =
                        canonicalPage === page.id ||
                        currentPage === page.id ||
                        currentPage === (page as { stableId?: string }).stableId;
                      const isSubAnimating = animatingPage?.id === page.id;
                      const prevGroup = idx > 0 ? listArr[idx - 1].groupEn : undefined;
                      const showGroupHeader = Boolean(page.groupEn && page.groupEn !== prevGroup);

                      return (
                        <React.Fragment key={page.id}>
                          {showGroupHeader && (
                            <div
                              className={`px-3 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--admin-text-muted)] ${
                                idx > 0 ? 'border-t border-[var(--admin-border)] mt-1' : ''
                              }`}
                            >
                              {isBn ? page.groupBn : page.groupEn}
                            </div>
                          )}
                          <button
                            type="button"
                            data-nav-item="submenu"
                            data-nav-active={isActive ? 'true' : 'false'}
                            onClick={() => {
                              triggerNavSlide('page', page.id);
                              window.dispatchEvent(new CustomEvent('alvina:close-overlays'));
                              onNavigate(page.id);
                              if (window.innerWidth < 1024) onClose();
                            }}
                            className={`alvina-nav-btn w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors text-left cursor-pointer border border-transparent focus-visible:outline-2 focus-visible:outline-[#F472B6] ${
                              isSubAnimating ? 'alvina-nav-slide-right' : ''
                            } ${
                              isActive ? 'font-bold' : 'font-medium text-[var(--admin-text-muted)]'
                            }`}
                          >
                            <span className="shrink-0 pl-1">
                              {getMenuIcon(
                                page.iconName || 'Settings',
                                isActive ? '' : 'text-[var(--admin-text-muted)]',
                                'w-3.5 h-3.5'
                              )}
                            </span>
                            <span className="truncate">
                              {isBn ? page.titleBn : page.titleEn}
                            </span>
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Preferences Footer */}
        <div
          ref={prefsRef}
          style={{ backgroundColor: 'var(--admin-sidebar, #FFFFFF)' }}
          className="relative p-2.5 border-t border-[var(--admin-border)] shrink-0"
        >
          {isExpanded ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsPrefsOpen(!isPrefsOpen)}
                className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[11px] font-medium text-[var(--admin-text-muted)] cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--admin-accent)] shrink-0" />
                  <span className="truncate">
                    {isBn ? 'সাইডবার মোড' : 'Sidebar'}:{' '}
                    <strong className="text-[var(--admin-text)]">
                      {sidebarModes.find((m) => m.id === sidebarMode)?.[isBn ? 'labelBn' : 'labelEn']}
                    </strong>
                  </span>
                </span>
                <ChevronDown className={`w-3 h-3 text-[var(--admin-text-muted)] transition-transform ${isPrefsOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onTogglePin}
              className="w-full flex items-center justify-center p-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
              title={isBn ? 'সাইডবার প্রসারিত করুন' : 'Expand Sidebar'}
              aria-label="Expand Sidebar"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}

          {isPrefsOpen && isExpanded && (
            <div className="absolute bottom-14 left-2.5 right-2.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm p-2 space-y-1 z-50">
              <div className="px-2.5 py-1 text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider border-b border-[var(--admin-border)]">
                {isBn ? 'সাইডবার আচরণ পছন্দ' : 'Sidebar Preferences'}
              </div>
              {sidebarModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChangeSidebarMode(m.id);
                    setIsPrefsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                    sidebarMode === m.id
                      ? 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-semibold'
                      : 'text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)]'
                  }`}
                >
                  <div>
                    <div className="leading-tight">{isBn ? m.labelBn : m.labelEn}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">{isBn ? m.descBn : m.descEn}</div>
                  </div>
                  {sidebarMode === m.id && <Check className="w-3.5 h-3.5 text-[var(--admin-accent)]" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
