import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  ChartNoAxesCombined,
  FileText,
  Folder,
  Globe,
  Heart,
  Images,
  Layers,
  LayoutDashboard,
  Mail,
  MessageSquare,
  MessagesSquare,
  Package,
  Palette,
  PencilRuler,
  Receipt,
  Search,
  Settings,
  Share2,
  ShoppingCart,
  Sparkles,
  Star,
  Ticket,
  TicketPercent,
  Users,
  UsersRound,
  Wallet,
} from 'lucide-react';
import {
  WEBSITE_GROUPS,
  WebsiteGroupDefinition,
  WebsiteGroupId,
  WebsiteNavItem,
  getWebsiteGroupById,
  getWebsiteGroupForPage,
} from '../../app/websiteNavigation';
import { resolveCanonicalPageId } from '../../app/navigation';
import { permissionService } from '../../services/permissions/permissionsService';
import {
  AffiliateCommissionRecord,
  AffiliatePartner,
  BankMfsAccount,
  CustomerReview,
  GuestCartSession,
  LandingPage,
  Language,
  MembershipTier,
  Order,
  Product,
  PromoCode,
  PromotionalBannerItem,
  RegisteredWebCustomer,
  SearchQueryLog,
  TrackingPixel,
  Website,
  WebsiteCollection,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
  WebsiteLead,
  WebsiteNotificationLog,
  WebsiteOfferCampaign,
} from '../../types';

const GROUP_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  UsersRound,
  Receipt,
  Users,
  ShoppingCart,
  Heart,
  MessageSquare,
  Mail,
  Star,
  Layers,
  Package,
  Sparkles,
  TicketPercent,
  Ticket,
  Award,
  Share2,
  PencilRuler,
  Palette,
  Images,
  Folder,
  FileText,
  Search,
  ChartNoAxesCombined,
  Settings,
  MessagesSquare,
  Bell,
  Wallet,
  Globe,
};

function renderMenuIcon(iconName: string, className: string) {
  const IconComp = GROUP_ICON_MAP[iconName] || Globe;
  return <IconComp className={className} />;
}

export interface WebsiteHubLiveMetrics {
  orders?: Order[];
  products?: Product[];
  registeredCustomers?: RegisteredWebCustomer[];
  guestCartSessions?: GuestCartSession[];
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  leads?: WebsiteLead[];
  customerMessages?: WebsiteCustomerMessage[];
  reviews?: CustomerReview[];
  websiteCollections?: WebsiteCollection[];
  coupons?: PromoCode[];
  offerCampaigns?: WebsiteOfferCampaign[];
  membershipTiers?: MembershipTier[];
  affiliates?: AffiliatePartner[];
  affiliateCommissions?: AffiliateCommissionRecord[];
  promotionalBanners?: PromotionalBannerItem[];
  websites?: Website[];
  landings?: LandingPage[];
  pixels?: TrackingPixel[];
  subscribersCount?: number;
  notificationLogs?: WebsiteNotificationLog[];
  searchQueryLogs?: SearchQueryLog[];
  bankMfsAccounts?: BankMfsAccount[];
}

interface WebsiteGroupHubViewProps {
  groupId: WebsiteGroupId;
  activePageId?: string;
  onNavigate: (pageId: string) => void;
  metrics?: WebsiteHubLiveMetrics;
  userRole?: string;
  staffAllowedPages?: string[];
  lang?: Language;
}

export const WebsiteGroupHubView: React.FC<WebsiteGroupHubViewProps> = ({
  groupId,
  activePageId,
  onNavigate,
  metrics = {},
  userRole = 'Admin',
  staffAllowedPages,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const group: WebsiteGroupDefinition = getWebsiteGroupById(groupId) || WEBSITE_GROUPS[0];
  const GroupIcon = GROUP_ICON_MAP[group.iconName] || Globe;

  const accessibleGroups = useMemo(() => {
    return WEBSITE_GROUPS.filter((grp) =>
      grp.items.some((item) => permissionService.canAccessPage(userRole, item.id, staffAllowedPages))
    );
  }, [userRole, staffAllowedPages]);

  const accessibleItems = useMemo(() => {
    return group.items.filter((item) =>
      permissionService.canAccessPage(userRole, item.id, staffAllowedPages)
    );
  }, [group.items, userRole, staffAllowedPages]);

  const itemStatusMap = useMemo(() => {
    const orders = (metrics.orders || []).filter((o) => !o.deletedAt && (!o.source || o.source === 'Website'));
    const products = metrics.products || [];
    const activeWebProducts = products.filter((p) => p.status === 'Active' && p.showOnWebsite !== false);
    const regCusts = metrics.registeredCustomers || [];
    const carts = metrics.guestCartSessions || [];
    const activeCarts = carts.filter((c) => !c.cartStatus || c.cartStatus === 'Active Cart');
    const abandonedCarts = carts.filter(
      (c) => c.cartStatus === 'Abandoned Cart' || c.cartStatus === 'Expired Cart'
    );
    const wishlistTotal = regCusts.reduce((sum, c) => sum + (c.wishlistProductIds?.length || 0), 0);
    const feedbackNew = (metrics.websiteCustomerFeedback || []).filter((f) => f.status === 'New').length;
    const feedbackAll = (metrics.websiteCustomerFeedback || []).length;
    const msgUnread = (metrics.customerMessages || []).filter((m) => m.status === 'Open').length;
    const leadsCount = (metrics.leads || []).length + (metrics.customerMessages || []).length;
    const reviewsAll = metrics.reviews || [];
    const reviewsPending = reviewsAll.filter((r) => r.status === 'Pending').length;
    const activeCoupons = (metrics.coupons || []).filter((c) => c.status === 'Active').length;
    const activeOffers = (metrics.offerCampaigns || []).filter((o) => o.status === 'Active').length;
    const activeTiers = (metrics.membershipTiers || []).length;
    const pendingAff = (metrics.affiliateCommissions || []).filter((a) => a.status === 'Pending').length;
    const affCount = (metrics.affiliates || []).length;
    const bannersCount = (metrics.promotionalBanners || []).filter((b) => b.isActive).length;
    const mediaCount = products.reduce(
      (sum, p) => sum + (p.image ? 1 : 0) + (p.galleryImages?.length || 0),
      0
    );
    const pixelsCount = (metrics.pixels || []).filter((p) => p.status === 'Active').length;
    const activeWebsites = (metrics.websites || []).filter((w) => w.status === 'Active').length;
    const bankCount = (metrics.bankMfsAccounts || []).filter((b) => b.status === 'Active').length;
    const searchesCount = (metrics.searchQueryLogs || []).length;
    const notifLogsCount = (metrics.notificationLogs || []).length;

    const map: Record<string, string> = {
      website_overview: isBn
        ? `${orders.length}টি অর্ডার · ${activeWebProducts.length}টি লাইভ পণ্য`
        : `${orders.length} Orders · ${activeWebProducts.length} Live SKUs`,
      website_orders: isBn
        ? `${orders.length}টি ওয়েবসাইট অর্ডার`
        : `${orders.length} Website Orders`,
      website_customers: isBn
        ? `${regCusts.length}টি অ্যাকাউন্ট`
        : `${regCusts.length} Accounts`,
      website_cart_products: isBn
        ? `${activeCarts.length}টি সক্রিয় · ${abandonedCarts.length}টি অসম্পূর্ণ`
        : `${activeCarts.length} Active · ${abandonedCarts.length} Abandoned`,
      website_wishlist: isBn
        ? `${wishlistTotal}টি পছন্দের পণ্য`
        : `${wishlistTotal} Saved Items`,
      website_customer_notes: isBn
        ? `${feedbackNew}টি নতুন · মোট ${feedbackAll}টি`
        : `${feedbackNew} New · ${feedbackAll} Total`,
      website_leads: isBn
        ? `${msgUnread}টি অপঠিত · ${leadsCount}টি রেকর্ড`
        : `${msgUnread} Unread · ${leadsCount} Records`,
      website_reviews: isBn
        ? `${reviewsPending}টি পেন্ডিং · ${reviewsAll.length}টি রিভিউ`
        : `${reviewsPending} Pending · ${reviewsAll.length} Total`,
      website_catalogue: isBn
        ? `${activeWebProducts.length}টি পণ্য · ${(metrics.websiteCollections || []).length}টি কালেকশন`
        : `${activeWebProducts.length} Live SKUs · ${(metrics.websiteCollections || []).length} Collections`,
      website_shop_the_look: isBn
        ? 'লুকবুক ও হটস্পট সক্রিয়'
        : 'Lookbook & Hotspots Live',
      website_offers: isBn
        ? `${activeCoupons}টি কুপন · ${activeOffers}টি অফার`
        : `${activeCoupons} Coupons · ${activeOffers} Campaigns`,
      website_membership: isBn
        ? `${activeTiers}টি মেম্বারশিপ টিয়ার`
        : `${activeTiers} Membership Tiers`,
      website_affiliates: isBn
        ? `${affCount} জন পার্টনার · ${pendingAff}টি পেন্ডিং`
        : `${affCount} Partners · ${pendingAff} Pending`,
      website_header: isBn ? 'হেডার, লোগো ও মেনু' : 'Header, Logo & Footer',
      banners_sliders: isBn
        ? `${bannersCount}টি সক্রিয় প্রমো ব্যানার`
        : `${bannersCount} Active Promo Banners`,
      media_library: isBn
        ? `${mediaCount}টি মিডিয়া অ্যাসেট`
        : `${mediaCount} Product & Site Assets`,
      website_content: isBn ? 'পলিসি ও কন্টেন্ট পেজ' : 'CMS & Policy Pages',
      website_seo_search: isBn
        ? `${searchesCount}টি লাইভ সার্চ লগ`
        : `${searchesCount} Search Query Logs`,
      analytics_tracking: isBn
        ? `${pixelsCount}টি অ্যাক্টিভ ট্র্যাকিং পিক্সেল`
        : `${pixelsCount} Active Pixels`,
      website_settings: isBn
        ? `${activeWebsites}টি অ্যাক্টিভ স্টোরফ্রন্ট`
        : `${activeWebsites} Active Storefronts`,
      website_newsletter: isBn
        ? `${metrics.subscribersCount || 0} জন সাবস্ক্রাইবার`
        : `${metrics.subscribersCount || 0} Subscribers`,
      website_notifications: isBn
        ? `${notifLogsCount}টি প্রেরিত নোটিফিকেশন`
        : `${notifLogsCount} Dispatched Logs`,
      website_payments_delivery: isBn
        ? `${bankCount}টি অ্যাক্টিভ ব্যাংক/এমএফএস`
        : `${bankCount} Bank & MFS Channels`,
    };
    return map;
  }, [metrics, isBn]);

  const resolvedActive = activePageId ? resolveCanonicalPageId(activePageId) : '';

  return (
    <div className="space-y-6">
      {/* Group Landing Header & Compact Group Switcher */}
      <div
        style={{
          backgroundColor: 'var(--alvina-w-card)',
          borderColor: 'var(--alvina-w-border)',
        }}
        className="p-5 sm:p-6 rounded-2xl border space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              style={{
                backgroundColor: 'var(--alvina-w-mist)',
                borderColor: 'var(--alvina-w-border)',
                color: 'var(--alvina-w-plum)',
              }}
              className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0"
            >
              <GroupIcon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div
                style={{ color: 'var(--alvina-w-muted)' }}
                className="text-xs font-semibold flex items-center gap-1.5"
              >
                <span>{isBn ? 'ওয়েবসাইট' : 'Website'}</span>
                <span aria-hidden="true">/</span>
                <span>{isBn ? group.titleBn : group.titleEn}</span>
              </div>
              <h2
                style={{ color: 'var(--alvina-w-text)' }}
                className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5"
              >
                {isBn ? group.titleBn : group.titleEn}
              </h2>
              <p
                style={{ color: 'var(--alvina-w-muted)' }}
                className="text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed"
              >
                {isBn ? group.descriptionBn : group.descriptionEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('website_overview')}
            style={{
              backgroundColor: 'var(--alvina-w-mist)',
              borderColor: 'var(--alvina-w-border)',
              color: 'var(--alvina-w-plum)',
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold hover:border-[#F472B6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>{isBn ? 'ওয়েবসাইট ওভারভিউ' : 'Website Overview'}</span>
          </button>
        </div>

        {/* 6-Group Quick Switcher */}
        <div
          style={{ borderColor: 'var(--alvina-w-border)' }}
          className="pt-4 border-t flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar"
        >
          {accessibleGroups.map((grp) => {
            const isActiveGroup = grp.groupId === group.groupId;
            return (
              <button
                key={grp.groupId}
                type="button"
                onClick={() => onNavigate(grp.groupRouteId)}
                style={
                  isActiveGroup
                    ? {
                        backgroundColor: 'var(--alvina-w-lilac)',
                        borderColor: 'var(--alvina-w-violet)',
                        color: 'var(--alvina-w-text)',
                      }
                    : {
                        backgroundColor: 'var(--alvina-w-mist)',
                        borderColor: 'var(--alvina-w-border)',
                        color: 'var(--alvina-w-plum)',
                      }
                }
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {renderMenuIcon(
                  grp.iconName,
                  isActiveGroup ? 'w-4 h-4 text-[#F472B6] shrink-0' : 'w-4 h-4 shrink-0 opacity-85'
                )}
                <span>{isBn ? grp.titleBn : grp.titleEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Grid of Larger Clickable Child Menu Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {accessibleItems.map((item: WebsiteNavItem) => {
          const isCurrent = resolvedActive === item.id;
          const liveSummary = itemStatusMap[item.id];
          return (
            <button
              key={item.stableId}
              type="button"
              onClick={() => onNavigate(item.id)}
              style={{
                backgroundColor: isCurrent ? 'var(--alvina-w-lilac)' : 'var(--alvina-w-card)',
                borderColor: isCurrent ? 'var(--alvina-w-violet)' : 'var(--alvina-w-border)',
                color: 'var(--alvina-w-text)',
              }}
              className="group w-full min-h-[132px] p-5 rounded-2xl border text-left flex flex-col justify-between gap-4 hover:border-[#F472B6] hover:bg-[var(--alvina-w-mist)] focus-visible:outline-2 focus-visible:outline-[#F472B6] cursor-pointer transition-colors duration-150"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    style={{
                      backgroundColor: isCurrent ? 'var(--alvina-w-violet)' : 'var(--alvina-w-mist)',
                      borderColor: isCurrent ? 'var(--alvina-w-violet)' : 'var(--alvina-w-border)',
                      color: isCurrent ? '#FEFDFE' : 'var(--alvina-w-plum)',
                    }}
                    className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors duration-150 group-hover:border-[#F472B6]"
                  >
                    {renderMenuIcon(item.iconName, 'w-5 h-5 shrink-0')}
                  </div>
                  <div className="min-w-0">
                    <h3
                      style={{ color: 'var(--alvina-w-text)' }}
                      className="text-[15px] font-bold leading-snug truncate"
                    >
                      {isBn ? item.titleBn : item.titleEn}
                    </h3>
                    <p
                      style={{ color: 'var(--alvina-w-muted)' }}
                      className="text-xs mt-1 leading-relaxed line-clamp-2"
                    >
                      {isBn ? item.descriptionBn : item.descriptionEn}
                    </p>
                  </div>
                </div>
              </div>

              <div
                style={{ borderColor: 'var(--alvina-w-border)' }}
                className="pt-3 border-t flex items-center justify-between gap-2 w-full text-xs"
              >
                <span
                  style={{ color: 'var(--alvina-w-muted)' }}
                  className="font-mono font-semibold tabular-nums truncate"
                >
                  {liveSummary || (isBn ? 'খুলুন' : 'Ready')}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#F472B6] whitespace-nowrap shrink-0">
                  <span>{isBn ? 'খুলুন' : 'Open'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface WebsiteGroupBreadcrumbBarProps {
  currentPageId: string;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  staffAllowedPages?: string[];
  lang?: Language;
}

export const WebsiteGroupBreadcrumbBar: React.FC<WebsiteGroupBreadcrumbBarProps> = ({
  currentPageId,
  onNavigate,
  userRole = 'Admin',
  staffAllowedPages,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const group = getWebsiteGroupForPage(currentPageId);
  if (!group || group.items.length <= 1) return null;

  const canonical = resolveCanonicalPageId(currentPageId);
  const accessibleSiblings = group.items.filter((item) =>
    permissionService.canAccessPage(userRole, item.id, staffAllowedPages)
  );
  if (accessibleSiblings.length <= 1) return null;

  return (
    <div
      style={{
        backgroundColor: 'var(--alvina-w-card)',
        borderColor: 'var(--alvina-w-border)',
      }}
      className="mb-4 px-3.5 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2.5"
    >
      <button
        type="button"
        onClick={() => onNavigate(group.groupRouteId)}
        style={{
          backgroundColor: 'var(--alvina-w-mist)',
          borderColor: 'var(--alvina-w-border)',
          color: 'var(--alvina-w-plum)',
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:border-[#F472B6] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
        <span>{isBn ? group.titleBn : group.titleEn}</span>
      </button>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar min-w-0">
        {accessibleSiblings.map((sib) => {
          const active = canonical === sib.id || currentPageId === sib.id;
          return (
            <button
              key={sib.stableId}
              type="button"
              onClick={() => onNavigate(sib.id)}
              style={
                active
                  ? {
                      backgroundColor: 'var(--alvina-w-violet)',
                      borderColor: 'var(--alvina-w-violet)',
                      color: '#FEFDFE',
                    }
                  : {
                      backgroundColor: 'var(--alvina-w-mist)',
                      borderColor: 'var(--alvina-w-border)',
                      color: 'var(--alvina-w-plum)',
                    }
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#F472B6]"
            >
              {renderMenuIcon(sib.iconName, 'w-3.5 h-3.5 shrink-0')}
              <span>{isBn ? sib.titleBn : sib.titleEn}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
