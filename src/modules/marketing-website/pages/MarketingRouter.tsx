import React, { useEffect, useState } from 'react';
import { LandingPagesRouter } from '../../landing-pages/pages/LandingPagesRouter';
import { WebsiteCmsFullView } from '../../../views/WebsiteCmsFullView';
import { MediaLibraryView } from '../../../views/MediaLibraryView';
import { WebsiteLeadsView } from '../../../views/WebsiteLeadsView';
import { CrmMarketingView } from '../../../views/CrmMarketingView';
import { StorefrontChannelsView } from '../../../views/StorefrontChannelsView';
import { OrdersView } from '../../../views/OrdersView';
import { InvoiceModal } from '../../../components/InvoiceModal';
import { WebsiteCatalogCollectionsView } from '../../../views/website/WebsiteCatalogCollectionsView';
import { WebsiteShopTheLookView } from '../../../views/website/WebsiteShopTheLookView';
import { WebsiteOffersCouponsView } from '../../../views/website/WebsiteOffersCouponsView';
import { WebsiteMembershipLoyaltyView } from '../../../views/website/WebsiteMembershipLoyaltyView';
import { WebsiteWishlistCartsView } from '../../../views/website/WebsiteWishlistCartsView';
import { WebsiteAffiliateManagerView } from '../../../views/website/WebsiteAffiliateManagerView';
import { WebsitePaymentsDeliveryView } from '../../../views/website/WebsitePaymentsDeliveryView';
import { WebsiteSupportNotificationsSeoView } from '../../../views/website/WebsiteSupportNotificationsSeoView';
import { WebsiteOverviewAnalytics } from '../../../views/website/WebsiteOverviewAnalytics';
import { MarketingOverviewAnalyticsView } from '../components/marketing/MarketingOverviewAnalyticsView';
import { MarketingCampaignsView } from '../components/marketing/MarketingCampaignsView';
import { MarketingAutomationsView } from '../components/marketing/MarketingAutomationsView';
import { MarketingAudiencesView } from '../components/marketing/MarketingAudiencesView';
import { MarketingEmailView } from '../components/marketing/MarketingEmailView';
import { MarketingFormsView } from '../components/marketing/MarketingFormsView';
import { MarketingChannelsView } from '../components/marketing/MarketingChannelsView';
import { MarketingCalendarView } from '../components/marketing/MarketingCalendarView';
import { MarketingReportsView } from '../components/marketing/MarketingReportsView';
import {
  WEBSITE_STABLE_ROUTE_ALIASES,
  getWebsiteGroupForPage,
  isWebsiteGroupRoute,
} from '../../../app/websiteNavigation';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  INITIAL_AFFILIATE_CONFIG,
  INITIAL_CONFIG,
  INITIAL_CUSTOMER_REVIEWS,
  INITIAL_DELIVERY_CONFIG,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_LOYALTY_RULES,
  INITIAL_MEMBERSHIP_TIERS,
  INITIAL_NOTIFICATION_SETTINGS,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PRODUCT_DISPLAY_CONFIG,
  INITIAL_SHOP_LOOK_CONFIG,
} from '../../../data/initialData';
import {
  Website,
  Merchant,
  LandingPage,
  CustomLandingTemplate,
  LandingRedirectRule,
  LandingImportRecord,
  LandingAnalyticsEvent,
  LandingFormDefinition,
  LandingLeadSubmission,
  LandingLeadSettings,
  LandingAbExperiment,
  BeautyService,
  BeautyPackage,
  BeautyBooking,
  BeautyGalleryItem,
  BeautySpecialist,
  PromoCode,
  FlashSale,
  GiftCard,
  LoyaltyAccount,
  AffiliatePartner,
  MarketingCampaign,
  SupportTicket,
  CrmCustomer,
  WebsiteLead,
  HomepageSectionConfig,
  CustomerReview,
  Product,
  Order,
  OrderStatus,
  CourierService,
  StaffMember,
  TrackingPixel,
  SystemConfig,
  Language,
  RegisteredWebCustomer,
  GuestCartSession,
  CartStatusType,
  NewsletterSubscriber as SharedNewsletterSubscriber,
  WebsiteCustomerFeedback,
  SizeGuideEntry,
  PromotionalBannerItem,
  DynamicCategory,
  BankMfsAccount,
  ShopLookConfig,
  WebsiteCollection,
  MembershipTier,
  LoyaltyRuleConfig,
  WebsiteOfferCampaign,
  WebsiteDeliveryConfig,
  WebsitePaymentConfig,
  ProductDisplayConfig,
  AffiliateConfig,
  AffiliateCommissionRecord,
  AffiliatePayoutRecord,
  WebsiteCustomerMessage,
  WebsiteNotificationLog,
  WebsiteNotificationSettings,
  SearchQueryLog,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  ReferralCampaignConfig,
  ReferralCustomerRecord,
  ReferralOrderReward,
  ExternalConnectionConfig,
  MarketingAutomation,
  MarketingAudience,
  MarketingEmailCampaign,
  MarketingForm,
  MarketingChannelConnection,
  MarketingCalendarReminder,
  SavedMarketingReport,
} from '../../../types';
import {
  Megaphone,
  Check,
  X,
  Star,
  Globe,
  Mail,
  StickyNote,
  Package,
  Plus,
  Trash2,
  Eye,
  ShoppingCart,
  MessageSquare,
  Users,
  Heart,
} from 'lucide-react';

interface MarketingRouterProps {
  pageId: string;
  websites: Website[];
  landings: LandingPage[];
  customLandingTemplates?: CustomLandingTemplate[];
  onSaveLandingTemplate?: (tpl: CustomLandingTemplate) => void | Promise<void>;
  onDeleteLandingTemplate?: (templateId: string) => void | Promise<void>;
  landingRedirects?: LandingRedirectRule[];
  landingImportHistory?: LandingImportRecord[];
  landingAnalyticsEvents?: LandingAnalyticsEvent[];
  landingForms?: LandingFormDefinition[];
  landingLeads?: LandingLeadSubmission[];
  landingLeadSettings?: LandingLeadSettings;
  landingAbExperiments?: LandingAbExperiment[];
  beautyServices?: BeautyService[];
  beautyPackages?: BeautyPackage[];
  beautyBookings?: BeautyBooking[];
  beautyGallery?: BeautyGalleryItem[];
  beautySpecialists?: BeautySpecialist[];
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onTrackLandingEvent?: (ev: Omit<LandingAnalyticsEvent, 'id' | 'timestamp'>) => void;
  onSaveLandingForm?: (form: LandingFormDefinition) => void | Promise<void>;
  onDeleteLandingForm?: (id: string) => void | Promise<void>;
  onUpdateLandingLead?: (lead: LandingLeadSubmission) => void | Promise<void>;
  onSaveLandingLeadSettings?: (settings: LandingLeadSettings) => void | Promise<void>;
  onSaveLandingAbExperiment?: (exp: LandingAbExperiment) => void | Promise<void>;
  onUpdateLandingAbStatus?: (id: string, status: LandingAbExperiment['status']) => void | Promise<void>;
  onSelectLandingAbWinner?: (id: string, winner: 'A' | 'B', applyToPage?: boolean) => void | Promise<void>;
  onRestoreLandingBackup?: (backupJson: unknown) => Promise<{ ok: boolean; landing?: LandingPage; error?: string }>;
  merchants: Merchant[];
  products?: Product[];
  orders?: Order[];
  couriers?: CourierService[];
  customOrderSources?: string[];
  staff?: StaffMember[];
  config?: SystemConfig;
  pixels?: TrackingPixel[];
  homepageSections?: HomepageSectionConfig[];
  reviews?: CustomerReview[];
  registeredCustomers?: RegisteredWebCustomer[];
  guestCartSessions?: GuestCartSession[];
  newsletterSubscribers?: SharedNewsletterSubscriber[];
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  websiteLeads?: WebsiteLead[];
  sizeGuides?: SizeGuideEntry[];
  promotionalBanners?: PromotionalBannerItem[];
  onSavePromotionalBanners?: (next: PromotionalBannerItem[]) => void;
  storeId?: string;
  onCustomerRegistered?: (customer: RegisteredWebCustomer) => void;
  onCartSessionUpdated?: (session: GuestCartSession) => void;
  onNewsletterSubscribed?: (subscriber: SharedNewsletterSubscriber) => void;
  onDeleteNewsletterSubscriber?: (id: string) => Promise<void> | void;
  onSaveWebsiteCustomerFeedback?: (fb: WebsiteCustomerFeedback) => void;
  onSaveWebsiteLead?: (lead: WebsiteLead) => void;
  onSaveHomepageSections?: (sections: HomepageSectionConfig[]) => void;
  onApproveReview?: (id: string) => void;
  onRejectReview?: (id: string) => void;
  onReplyReview?: (id: string, reply: string) => void;
  coupons?: PromoCode[];
  flashSales?: FlashSale[];
  giftCards?: GiftCard[];
  loyalty?: LoyaltyAccount[];
  affiliates?: AffiliatePartner[];
  campaigns?: MarketingCampaign[];
  tickets?: SupportTicket[];
  customers?: CrmCustomer[];
  onSaveWebsite: (website: Website) => void;
  onDeleteWebsite: (id: number) => void;
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (id: number) => void;
  onSaveOrder?: (order: Order) => void;
  onUpdateOrderStatus?: (orderId: number, status: OrderStatus | string) => void;
  onDeleteOrder?: (id: number) => void;
  onSaveProduct?: (product: Product) => Promise<{ success: boolean; error?: string }> | void;
  onSaveCoupon?: (c: PromoCode) => void;
  onSaveCampaign?: (cmp: MarketingCampaign) => void;
  onSavePixel?: (tp: TrackingPixel) => void;
  onDeletePixel?: (id: number) => void;
  onSaveConfig?: (cfg: SystemConfig) => void;
  onToggleBlacklist?: (id: number) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffAllowedPages?: string[];
  staffGrantedPermissions?: string[];
  lang?: Language;
  // Extended Website Management Props
  dynamicCategories?: DynamicCategory[];
  bankMfsAccounts?: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  onSaveProductsBatch?: (next: Product[]) => void;
  shopLookConfig?: ShopLookConfig;
  websiteCollections?: WebsiteCollection[];
  membershipTiers?: MembershipTier[];
  loyaltyRules?: LoyaltyRuleConfig;
  offerCampaigns?: WebsiteOfferCampaign[];
  deliveryConfig?: WebsiteDeliveryConfig;
  paymentConfig?: WebsitePaymentConfig;
  productDisplayConfig?: ProductDisplayConfig;
  affiliateConfig?: AffiliateConfig;
  affiliateCommissions?: AffiliateCommissionRecord[];
  affiliatePayouts?: AffiliatePayoutRecord[];
  websiteCustomerMessages?: WebsiteCustomerMessage[];
  websiteNotificationLogs?: WebsiteNotificationLog[];
  websiteNotificationSettings?: WebsiteNotificationSettings;
  searchQueryLogs?: SearchQueryLog[];
  onSaveShopLookConfig?: (next: ShopLookConfig) => void;
  onSaveWebsiteCollections?: (next: WebsiteCollection[]) => void;
  onSaveMembershipTiers?: (next: MembershipTier[]) => void;
  onSaveLoyaltyRules?: (next: LoyaltyRuleConfig) => void;
  onSaveOfferCampaigns?: (next: WebsiteOfferCampaign[]) => void;
  onSaveDeliveryConfig?: (next: WebsiteDeliveryConfig) => void;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onSaveProductDisplayConfig?: (next: ProductDisplayConfig) => void;
  onSaveAffiliateConfig?: (next: AffiliateConfig) => void;
  onSaveRegisteredCustomers?: (next: RegisteredWebCustomer[]) => void;
  onSaveWebsiteCustomerMessages?: (next: WebsiteCustomerMessage[]) => void;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  onVerifyBankTransfer?: (orderId: number, decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification', note?: string) => Promise<{ ok: boolean; error?: string }>;
  onProcessAffiliatePayout?: (payload: {
    action: 'approve' | 'payout';
    commissionIds?: string[];
    affiliatePhone?: string;
    affiliateName?: string;
    method?: 'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit';
    referenceId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSaveReviewsBatch?: (next: CustomerReview[]) => void;
  onSaveCouponsBatch?: (next: PromoCode[]) => void;
  customerGroups?: CustomerGroupRecord[];
  customerSegments?: CustomerSegmentRecord[];
  referrers?: ReferralCustomerRecord[];
  referralRewards?: ReferralOrderReward[];
  referralConfig?: ReferralCampaignConfig;
  externalConnections?: ExternalConnectionConfig[];
  marketingAutomations?: MarketingAutomation[];
  marketingAudiences?: MarketingAudience[];
  marketingEmailCampaigns?: MarketingEmailCampaign[];
  marketingForms?: MarketingForm[];
  marketingChannels?: MarketingChannelConnection[];
  marketingCalendarReminders?: MarketingCalendarReminder[];
  savedMarketingReports?: SavedMarketingReport[];
  onSaveMarketingAutomations?: (next: MarketingAutomation[]) => void;
  onSaveMarketingAudiences?: (next: MarketingAudience[]) => void;
  onSaveMarketingEmailCampaigns?: (next: MarketingEmailCampaign[]) => void;
  onSaveMarketingForms?: (next: MarketingForm[]) => void;
  onSaveMarketingChannels?: (next: MarketingChannelConnection[]) => void;
  onSaveMarketingCalendarReminders?: (next: MarketingCalendarReminder[]) => void;
  onSaveSavedMarketingReports?: (next: SavedMarketingReport[]) => void;
  onSaveFlashSale?: (fs: FlashSale) => void;
  onUpdateFlashSale?: (fs: FlashSale) => void;
  onDeleteFlashSale?: (id: number) => void;
  onSaveGiftCard?: (gc: GiftCard) => void;
  onUpdateGiftCard?: (gc: GiftCard) => void;
  onSaveLoyalty?: (ly: LoyaltyAccount) => void;
}

interface NewsletterSubscriber {
  id: string;
  email: string;
  name?: string;
  source: string;
  subscribedAt: string;
  status: 'Subscribed' | 'Unsubscribed';
}

interface WebCustomerNote {
  id: string;
  customerName: string;
  phone: string;
  note: string;
  tag: 'VIP' | 'Size Preference' | 'Delivery Instruction' | 'Follow-up';
  createdAt: string;
}

export const MarketingRouter: React.FC<MarketingRouterProps> = ({
  pageId: rawPageId,
  websites,
  landings,
  customLandingTemplates = [],
  onSaveLandingTemplate,
  onDeleteLandingTemplate,
  landingRedirects = [],
  landingImportHistory = [],
  landingAnalyticsEvents = [],
  landingForms = [],
  landingLeads = [],
  landingLeadSettings,
  landingAbExperiments = [],
  beautyServices = [],
  beautyPackages = [],
  beautyBookings = [],
  beautyGallery = [],
  beautySpecialists = [],
  onSaveLandingRedirects,
  onRecordLandingImport,
  onTrackLandingEvent,
  onSaveLandingForm,
  onDeleteLandingForm,
  onUpdateLandingLead,
  onSaveLandingLeadSettings,
  onSaveLandingAbExperiment,
  onUpdateLandingAbStatus,
  onSelectLandingAbWinner,
  onRestoreLandingBackup,
  merchants,
  products = [],
  orders = [],
  couriers = [],
  customOrderSources = [],
  staff = [],
  config = INITIAL_CONFIG,
  pixels = [],
  homepageSections = INITIAL_HOMEPAGE_SECTIONS,
  reviews = INITIAL_CUSTOMER_REVIEWS,
  registeredCustomers = [],
  guestCartSessions = [],
  newsletterSubscribers = [],
  websiteCustomerFeedback = [],
  websiteLeads,
  sizeGuides = [],
  promotionalBanners = [],
  onSavePromotionalBanners,
  storeId,
  onCustomerRegistered,
  onCartSessionUpdated,
  onNewsletterSubscribed,
  onDeleteNewsletterSubscriber,
  onSaveWebsiteCustomerFeedback,
  onSaveWebsiteLead,
  onSaveHomepageSections = () => {},
  onApproveReview = () => {},
  onRejectReview = () => {},
  onReplyReview = () => {},
  coupons = [],
  flashSales = [],
  giftCards = [],
  loyalty = [],
  affiliates = [],
  campaigns = [],
  tickets = [],
  customers = [],
  onSaveWebsite,
  onSaveLanding,
  onDeleteLanding,
  onSaveOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onSaveProduct,
  onSaveCoupon = () => {},
  onSaveCampaign = () => {},
  onSavePixel = () => {},
  onDeletePixel,
  onSaveConfig = () => {},
  onToggleBlacklist = () => {},
  onNotify,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffAllowedPages,
  staffGrantedPermissions,
  lang = 'en',
  dynamicCategories = [],
  bankMfsAccounts = [],
  onSaveBankMfsAccounts,
  onSaveProductsBatch,
  shopLookConfig = INITIAL_SHOP_LOOK_CONFIG,
  websiteCollections = [],
  membershipTiers = INITIAL_MEMBERSHIP_TIERS,
  loyaltyRules = INITIAL_LOYALTY_RULES,
  offerCampaigns = [],
  deliveryConfig = INITIAL_DELIVERY_CONFIG,
  paymentConfig = INITIAL_PAYMENT_CONFIG,
  productDisplayConfig = INITIAL_PRODUCT_DISPLAY_CONFIG,
  affiliateConfig = INITIAL_AFFILIATE_CONFIG,
  affiliateCommissions = [],
  affiliatePayouts = [],
  websiteCustomerMessages = [],
  websiteNotificationLogs = [],
  websiteNotificationSettings = INITIAL_NOTIFICATION_SETTINGS,
  searchQueryLogs = [],
  onSaveShopLookConfig,
  onSaveWebsiteCollections,
  onSaveMembershipTiers,
  onSaveLoyaltyRules,
  onSaveOfferCampaigns,
  onSaveDeliveryConfig,
  onSavePaymentConfig,
  onSaveProductDisplayConfig,
  onSaveAffiliateConfig,
  onSaveRegisteredCustomers,
  onSaveWebsiteCustomerMessages,
  onSaveWebsiteNotificationSettings,
  onVerifyBankTransfer,
  onProcessAffiliatePayout,
  onSaveReviewsBatch,
  onSaveCouponsBatch,
  customerGroups = [],
  customerSegments = [],
  referrers = [],
  referralRewards = [],
  referralConfig,
  externalConnections = [],
  marketingAutomations = [],
  marketingAudiences = [],
  marketingEmailCampaigns = [],
  marketingForms = [],
  marketingChannels = [],
  marketingCalendarReminders = [],
  savedMarketingReports = [],
  onSaveMarketingAutomations = () => {},
  onSaveMarketingAudiences = () => {},
  onSaveMarketingEmailCampaigns = () => {},
  onSaveMarketingForms = () => {},
  onSaveMarketingChannels = () => {},
  onSaveMarketingCalendarReminders = () => {},
  onSaveSavedMarketingReports = () => {},
  onSaveFlashSale,
  onUpdateFlashSale,
  onDeleteFlashSale,
  onSaveGiftCard,
  onUpdateGiftCard,
  onSaveLoyalty,
}) => {
  const pageId = WEBSITE_STABLE_ROUTE_ALIASES[rawPageId] || rawPageId;
  const isBn = lang === 'bn';
  const [reviewRatingFilter, setReviewRatingFilter] = useState<'All' | number>('All');
  const [reviewDivisionFilter, setReviewDivisionFilter] = useState<'All' | 'Dress' | 'Skincare'>('All');
  const [webCustSearch, setWebCustSearch] = useState('');

  const [leadsList, setLeadsList] = useState<WebsiteLead[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_website_leads_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const effectiveLeads = websiteLeads && websiteLeads.length > 0 ? websiteLeads : leadsList;
  const [cartStatusFilter, setCartStatusFilter] = useState<'All' | CartStatusType>('All');
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Review reply draft map
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Newsletter state synced with backend newsletterSubscribers
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_website_newsletter_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newSubEmail, setNewSubEmail] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const mergedSubscribers = React.useMemo(() => {
    const map = new Map<string, NewsletterSubscriber>();
    for (const s of newsletterSubscribers) {
      map.set(s.email.toLowerCase(), {
        id: s.id,
        email: s.email,
        name: s.name,
        source: s.source === 'landing' ? `Landing${s.slug ? ` (${s.slug})` : ''}` : 'Website Footer',
        subscribedAt: (s.subscribedAt || '').slice(0, 10),
        status: 'Subscribed',
      });
    }
    for (const local of subscribers) {
      if (!map.has(local.email.toLowerCase())) {
        map.set(local.email.toLowerCase(), local);
      }
    }
    return Array.from(map.values());
  }, [newsletterSubscribers, subscribers]);

  // Website customer notes state persisted (zero fake seed data)
  const [webNotes, setWebNotes] = useState<WebCustomerNote[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_website_cust_notes_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [noteForm, setNoteForm] = useState({ customerName: '', phone: '', note: '', tag: 'VIP' as WebCustomerNote['tag'] });

  // Website catalogue filter
  const [catSearch, setCatSearch] = useState('');

  // Persist leadsList helper
  const saveLeads = (next: WebsiteLead[]) => {
    setLeadsList(next);
    try {
      localStorage.setItem('alvina_website_leads_v1', JSON.stringify(next));
    } catch {}
  };

  const [websiteSettingsTab, setWebsiteSettingsTab] = useState<'general' | 'domains'>('general');
  const [showRegisteredAccountsModal, setShowRegisteredAccountsModal] = useState(false);
  const [cartViewTab, setCartViewTab] = useState<'carts' | 'wishlist'>(
    rawPageId === 'website_wishlist' ? 'wishlist' : 'carts'
  );

  useEffect(() => {
    if (rawPageId === 'website_wishlist') {
      setCartViewTab('wishlist');
    } else if (rawPageId === 'website_cart_products' || rawPageId === 'abandoned_carts') {
      setCartViewTab('carts');
    }
  }, [rawPageId]);

  useEffect(() => {
    if (!showRegisteredAccountsModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowRegisteredAccountsModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showRegisteredAccountsModal]);

  useEffect(() => {
    if (pageId !== 'website_settings') {
      setWebsiteSettingsTab('general');
    }
    if (pageId !== 'website_customers') {
      setShowRegisteredAccountsModal(false);
    }
  }, [pageId]);

  // Resolve any group route directly to its first accessible child page (never show Group Hub cards)
  const effectivePageId = React.useMemo(() => {
    if (!isWebsiteGroupRoute(pageId)) return pageId;
    const grp = getWebsiteGroupForPage(pageId);
    if (!grp) return 'website_overview';
    const firstAllowed = grp.items.find(
      (item) =>
        permissionService.hasPermission(userRole, item.permission as Parameters<typeof permissionService.hasPermission>[1]) &&
        (!staffAllowedPages || staffAllowedPages.length === 0 || staffAllowedPages.includes(item.id))
    );
    return firstAllowed?.id || grp.items[0]?.id || 'website_overview';
  }, [pageId, userRole, staffAllowedPages]);

  const renderWebsiteOverview = () => (
    <div className="space-y-5">
      <div className="px-5 py-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
          <Globe className="w-5 h-5 text-[var(--admin-text)]" />
          <span>{isBn ? 'ওয়েবসাইট ওভারভিউ' : 'Website Overview'}</span>
        </h2>
      </div>

      <WebsiteOverviewAnalytics
        orders={orders}
        products={products}
        registeredCustomers={registeredCustomers}
        guestCartSessions={guestCartSessions}
        coupons={coupons}
        offerCampaigns={offerCampaigns}
        membershipTiers={membershipTiers}
        affiliateCommissions={affiliateCommissions}
        customerReviews={reviews}
        bankMfsAccounts={bankMfsAccounts}
        lang={lang}
      />
    </div>
  );

  const renderRouteContent = (): React.ReactNode => {
    const activeRoute = effectivePageId;

  const LANDING_MODULE_ROUTES = new Set([
    'landing_overview',
    'landing_pages.overview',
    'all_landing_pages',
    'landings',
    'create_landing_page',
    'import_landing_page',
    'landing_templates',
    'visual_builder',
    'landing_forms_leads',
    'landing_forms',
    'landing_analytics',
    'landing_settings',
    'landing_leads',
    'landing_history',
    'landing_pages.all',
    'landing_pages.create',
    'landing_pages.import',
    'landing_pages.templates',
    'landing_pages.builder',
    'landing_pages.forms',
    'landing_pages.leads',
    'landing_pages.analytics',
  ]);

  if (LANDING_MODULE_ROUTES.has(activeRoute) || LANDING_MODULE_ROUTES.has(rawPageId)) {
    void onTrackLandingEvent;
    return (
      <LandingPagesRouter
        pageId={LANDING_MODULE_ROUTES.has(rawPageId) ? rawPageId : activeRoute}
        landings={landings}
        products={products}
        orders={orders}
        staff={staff}
        customers={customers}
        config={config}
        reviews={reviews}
        campaigns={campaigns}
        coupons={coupons}
        dynamicCategories={dynamicCategories}
        websiteCollections={websiteCollections}
        customLandingTemplates={customLandingTemplates}
        landingRedirects={landingRedirects}
        landingImportHistory={landingImportHistory}
        landingAnalyticsEvents={landingAnalyticsEvents}
        landingForms={landingForms}
        landingLeads={landingLeads}
        landingLeadSettings={landingLeadSettings}
        landingAbExperiments={landingAbExperiments}
        beautyServices={beautyServices}
        beautyPackages={beautyPackages}
        beautyBookings={beautyBookings}
        beautyGallery={beautyGallery}
        beautySpecialists={beautySpecialists}
        onSaveLanding={onSaveLanding}
        onDeleteLanding={onDeleteLanding}
        onSaveLandingTemplate={onSaveLandingTemplate}
        onDeleteLandingTemplate={onDeleteLandingTemplate}
        onSaveLandingRedirects={onSaveLandingRedirects}
        onRecordLandingImport={onRecordLandingImport}
        onSaveLandingForm={onSaveLandingForm}
        onDeleteLandingForm={onDeleteLandingForm}
        onUpdateLandingLead={onUpdateLandingLead}
        onSaveLandingLeadSettings={onSaveLandingLeadSettings}
        onSaveLandingAbExperiment={onSaveLandingAbExperiment}
        onUpdateLandingAbStatus={onUpdateLandingAbStatus}
        onSelectLandingAbWinner={onSelectLandingAbWinner}
        onRestoreLandingBackup={onRestoreLandingBackup}
        onNavigate={onNavigate}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  // 2a. Website Storefront Orders
  if (activeRoute === 'website_orders') {
    return (
      <div className="space-y-4">

        <OrdersView
          orders={orders}
          products={products}
          couriers={couriers}
          customOrderSources={customOrderSources}
          config={config}
          initialSourceFilter="Website"
          websiteMode={true}
          onEditOrder={() => onNavigate('manual_orders')}
          onDeleteOrder={(id) => onDeleteOrder?.(id)}
          onUpdateStatus={(id, st) => onUpdateOrderStatus?.(id, st)}
          onOpenInvoice={(order) => setInvoiceOrder(order)}
          onNewOrder={() => onNavigate('manual_orders')}
          onOpenBulkCourier={() => onNavigate('bulk_courier_booking')}
          onOpenCourierSettings={() => onNavigate('courier_services')}
          onUpdateOrder={(o) => onSaveOrder?.(o)}
          onNavigateToExchange={() => onNavigate('exchange_requests')}
          onNavigateToReturn={() => onNavigate('return_requests')}
          lang={lang}
        />

        {invoiceOrder && (
          <InvoiceModal
            order={invoiceOrder}
            config={config}
            lang={lang}
            onClose={() => setInvoiceOrder(null)}
          />
        )}
      </div>
    );
  }

  // 2a-2. Website Customers (Square Registered Accounts Trigger + Modal + CRM Directory)
  if (activeRoute === 'website_customers' || activeRoute === 'website_registered_customers') {
    const webOrders = orders.filter((o) => !o.deletedAt && (!o.source || o.source === 'Website'));
    const webPhones = new Set(webOrders.map((o) => o.phone));
    const webCustomers = customers.filter((c) => webPhones.has(c.phone));
    const qCust = webCustSearch.trim().toLowerCase();
    const filteredRegisteredCustomers = registeredCustomers.filter((rc) => {
      if (!qCust) return true;
      return (
        (rc.name || '').toLowerCase().includes(qCust) ||
        (rc.phone || '').toLowerCase().includes(qCust) ||
        (rc.email || '').toLowerCase().includes(qCust) ||
        (rc.id || '').toLowerCase().includes(qCust)
      );
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => setShowRegisteredAccountsModal(true)}
            className="w-36 h-36 rounded-2xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] p-4 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center text-[var(--admin-text)]">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-[var(--admin-text)] leading-tight">
              {isBn ? 'রেজিস্টার্ড ওয়েবসাইট অ্যাকাউন্ট' : 'Registered Website Accounts'}
            </span>
            <span className="text-xs font-mono font-bold text-[var(--admin-text-muted)] tabular-nums">
              {registeredCustomers.length}
            </span>
          </button>
        </div>

        <CrmMarketingView
          customers={webCustomers}
          orders={webOrders}
          coupons={coupons}
          flashSales={flashSales}
          giftCards={giftCards}
          loyalty={loyalty}
          affiliates={affiliates}
          campaigns={campaigns}
          tickets={tickets}
          onToggleBlacklist={onToggleBlacklist}
          onSaveCoupon={onSaveCoupon}
          onSaveCampaign={onSaveCampaign}
          initialTab="crm"
          hideHeaderTabs={true}
          lang={lang}
        />

        {showRegisteredAccountsModal && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowRegisteredAccountsModal(false)}
          >
            <div
              className="w-full max-w-5xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--admin-text)]" />
                  <h3 className="text-sm font-bold text-[var(--admin-text)]">
                    {isBn ? 'রেজিস্টার্ড ওয়েবসাইট মেম্বার অ্যাকাউন্ট' : 'Registered Website Accounts'}
                  </h3>
                  <span className="text-xs font-mono text-[var(--admin-text-muted)] tabular-nums">
                    ({filteredRegisteredCustomers.length})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={webCustSearch}
                    onChange={(e) => setWebCustSearch(e.target.value)}
                    placeholder={isBn ? 'নাম, ফোন বা ইমেইল খুঁজুন...' : 'Search name, phone or email...'}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisteredAccountsModal(false)}
                    className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-auto flex-1">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] sticky top-0">
                    <tr>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Phone & Email</th>
                      <th className="p-3">Tier & Points</th>
                      <th className="p-3">Birthday & Anniversary</th>
                      <th className="p-3 text-right">Wishlist / Orders</th>
                      <th className="p-3">Last Login</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {filteredRegisteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                          {isBn ? 'কোনো মিল পাওয়া যায়নি বা এখনো রেজিস্টার্ড ওয়েবসাইট কাস্টমার নেই।' : 'No matching registered storefront accounts found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredRegisteredCustomers.map((rc) => {
                        const tierName =
                          membershipTiers.find((t) => t.id === rc.membershipTierId)?.name || 'Regular Member';
                        const cleanPhone = (rc.phone || '').replace(/[^0-9+]/g, '');
                        const custOrdersCount = orders.filter(
                          (o) => !o.deletedAt && (o.phone || '').replace(/[^0-9+]/g, '') === cleanPhone
                        ).length;
                        return (
                          <tr key={rc.id} className="hover:bg-[var(--admin-soft-bg)]">
                            <td className="p-3">
                              <div className="font-bold text-[var(--admin-text)]">{rc.name}</div>
                              <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">{rc.id}</div>
                            </td>
                            <td className="p-3">
                              <div className="font-mono text-[var(--admin-text)]">{rc.phone}</div>
                              <div className="text-[11px] text-[var(--admin-text-muted)]">{rc.email || '—'}</div>
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0F2342] text-white keep-white">
                                {tierName}
                              </span>
                              <div className="font-mono text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                                {rc.rewardPoints || 0} pts
                              </div>
                            </td>
                            <td className="p-3 text-[11px] text-[var(--admin-text-muted)] font-mono">
                              {rc.birthday || '—'}
                              {rc.weddingAnniversary ? ` · ${rc.weddingAnniversary}` : ''}
                            </td>
                            <td className="p-3 text-right font-mono">
                              <span className="text-[var(--admin-text)]">♥ {(rc.wishlistProductIds || []).length}</span> ·{' '}
                              <span className="text-[var(--admin-text-muted)]">{custOrdersCount} orders</span>
                            </td>
                            <td className="p-3 font-mono text-[var(--admin-text-muted)]">
                              {rc.lastLoginAt ? rc.lastLoginAt.slice(0, 16).replace('T', ' ') : (rc.createdAt || '').slice(0, 10)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }


  // 4. Central Media Library & Asset Manager
  if (activeRoute === 'media_library' || rawPageId === 'image_manager' || rawPageId === 'imageManager') {
    return (
      <MediaLibraryView
        products={products}
        landings={landings}
        onSaveProduct={onSaveProduct}
        userRole={userRole}
        lang={lang}
      />
    );
  }

  // 5. Analytics & Tracking Pixels
  if (activeRoute === 'analytics_tracking' || activeRoute === 'pixels') {
    return (
      <StorefrontChannelsView
        pixels={pixels}
        config={config}
        onSavePixel={onSavePixel}
        onDeletePixel={onDeletePixel}
        onSaveConfig={onSaveConfig}
        initialTab="pixels"
        lang={lang}
      />
    );
  }

  // 6. Website Product Reviews Moderation (Upgraded: Rating/Division Filter, Featured, Hide, Verified, Photos)
  if (activeRoute === 'website_reviews' || activeRoute === 'customer_reviews_mkt') {
    const filteredReviews = reviews.filter((r) => {
      if (reviewRatingFilter !== 'All' && r.rating !== reviewRatingFilter) return false;
      if (reviewDivisionFilter !== 'All' && (r.division || 'Dress') !== reviewDivisionFilter) return false;
      return true;
    });
    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
        : '0.0';

    const updateReviewRow = (rev: CustomerReview, patch: Partial<CustomerReview>) => {
      if (onSaveReviewsBatch) {
        onSaveReviewsBatch(reviews.map((item) => (item.id === rev.id ? { ...item, ...patch } : item)));
      }
    };

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400" />
              <span>{isBn ? 'ওয়েবসাইট রিভিউ' : 'Website Reviews'}</span>
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-amber-400 px-3 py-1 rounded-xl bg-amber-500/10">
              ★ {avgRating} Avg ({reviews.length})
            </span>
            <span className="font-mono text-[var(--admin-soft-text)] px-3 py-1 rounded-xl bg-[var(--admin-surface)] tabular-nums">
              {reviews.filter((r) => r.status === 'Pending').length} Pending
            </span>
          </div>
        </div>

        <div className="p-3 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 5, 4, 3, 2, 1] as const).map((rt) => (
              <button
                key={String(rt)}
                type="button"
                onClick={() => setReviewRatingFilter(rt)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  reviewRatingFilter === rt
                    ? 'bg-[#0F2342] text-white'
                    : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                }`}
              >
                {rt === 'All' ? 'All Stars' : `★ ${rt}`}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {(['All', 'Dress', 'Skincare'] as const).map((dv) => (
              <button
                key={dv}
                type="button"
                onClick={() => setReviewDivisionFilter(dv)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  reviewDivisionFilter === dv
                    ? 'bg-[#0F2342] text-white'
                    : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                }`}
              >
                {dv}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredReviews.map((rev) => (
            <div key={rev.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[var(--admin-text)] text-sm">{rev.customerName}</span>
                  <span className="text-amber-400 font-mono">★ {rev.rating}/5</span>
                  <span className="text-[var(--admin-text-muted)]">• {rev.productName}</span>
                  {rev.verifiedPurchase && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300">
                      Verified Purchase
                    </span>
                  )}
                  {rev.featured && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300">
                      Featured
                    </span>
                  )}
                  {(rev.reportedCount || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300">
                      {rev.reportedCount} Reports
                    </span>
                  )}
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    rev.status === 'Approved'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : rev.status === 'Rejected' || rev.status === 'Hidden'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {rev.status}
                </span>
              </div>
              <p className="text-[var(--admin-text)] leading-relaxed">{rev.comment}</p>
              {rev.customerImages && rev.customerImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {rev.customerImages.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt="Customer review"
                      className="w-14 h-14 rounded-lg object-cover border border-[var(--admin-border)]"
                    />
                  ))}
                </div>
              )}
              {rev.reply && (
                <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)]">
                  <span className="font-bold">ALVINA Reply:</span> {rev.reply}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
                <input
                  value={replyDrafts[rev.id] ?? rev.reply ?? ''}
                  onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                  placeholder={isBn ? 'অ্যাডমিন রিপ্লাই লিখুন...' : 'Write an official boutique reply...'}
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const txt = replyDrafts[rev.id] || 'Thank you for shopping with ALVINA!';
                    if (onSaveReviewsBatch) updateReviewRow(rev, { reply: txt });
                    else onReplyReview(rev.id, txt);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] font-semibold cursor-pointer"
                >
                  {isBn ? 'রিপ্লাই সেভ' : 'Save Reply'}
                </button>
                <button
                  type="button"
                  onClick={() => updateReviewRow(rev, { featured: !rev.featured })}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                    rev.featured
                      ? 'bg-amber-500 text-black'
                      : 'bg-[var(--admin-surface)] text-amber-300 border border-[var(--admin-border)]'
                  }`}
                >
                  {rev.featured ? 'Unfeature' : 'Feature'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onSaveReviewsBatch) updateReviewRow(rev, { status: 'Approved' });
                    else onApproveReview(rev.id);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-black font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isBn ? 'অনুমোদন' : 'Approve'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onSaveReviewsBatch) updateReviewRow(rev, { status: 'Hidden' });
                    else onRejectReview(rev.id);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white font-bold cursor-pointer inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isBn ? 'লুকান' : 'Hide'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 7. Website Newsletter Subscribers (kept intact under Website menu)
  if (activeRoute === 'website_newsletter') {
    const saveSubs = (next: NewsletterSubscriber[]) => {
      setSubscribers(next);
      try {
        localStorage.setItem('alvina_website_newsletter_v1', JSON.stringify(next));
      } catch {}
    };

    const handleAddSub = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newSubEmail.trim()) return;
      try {
        const res = await fetch('/api/storefront/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: newSubEmail.trim(),
            name: newSubName.trim() || 'Boutique Subscriber',
            source: 'website',
            storeId,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.subscriber) {
          onNewsletterSubscribed?.(data.subscriber);
          onNotify?.('success', 'Newsletter subscriber saved!');
        } else {
          saveSubs([
            {
              id: `nl-${Date.now()}`,
              email: newSubEmail.trim(),
              name: newSubName.trim() || 'Boutique Subscriber',
              source: 'Admin Manual Add',
              subscribedAt: new Date().toISOString().slice(0, 10),
              status: 'Subscribed',
            },
            ...subscribers,
          ]);
        }
      } catch {
        saveSubs([
          {
            id: `nl-${Date.now()}`,
            email: newSubEmail.trim(),
            name: newSubName.trim() || 'Boutique Subscriber',
            source: 'Admin Manual Add',
            subscribedAt: new Date().toISOString().slice(0, 10),
            status: 'Subscribed',
          },
          ...subscribers,
        ]);
      }
      setNewSubEmail('');
      setNewSubName('');
    };

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#60A5FA]" />
              <span>{isBn ? 'নিউজলেটার সাবস্ক্রাইবার' : 'Newsletter Subscribers'}</span>
            </h2>
          </div>
          <span className="text-xs font-mono text-emerald-300 px-3 py-1 rounded-xl bg-emerald-500/15 tabular-nums">
            {mergedSubscribers.filter((s) => s.status === 'Subscribed').length} Active
          </span>
        </div>

        <form onSubmit={handleAddSub} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap gap-2 text-xs">
          <input
            type="email"
            required
            value={newSubEmail}
            onChange={(e) => setNewSubEmail(e.target.value)}
            placeholder={isBn ? 'ইমেইল ঠিকানা...' : 'Subscriber email...'}
            className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <input
            type="text"
            value={newSubName}
            onChange={(e) => setNewSubName(e.target.value)}
            placeholder={isBn ? 'নাম (ঐচ্ছিক)' : 'Customer Name (optional)'}
            className="w-48 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'যোগ করুন' : 'Add Subscriber'}</span>
          </button>
        </form>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">{isBn ? 'ইমেইল' : 'Email'}</th>
                <th className="p-3">{isBn ? 'নাম' : 'Name'}</th>
                <th className="p-3">{isBn ? 'উৎস' : 'Source'}</th>
                <th className="p-3">{isBn ? 'তারিখ' : 'Date'}</th>
                <th className="p-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {mergedSubscribers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'এখনো কোনো নিউজলেটার সাবস্ক্রাইবার নেই।' : 'No newsletter subscribers yet. Storefront opt-ins appear here automatically.'}
                  </td>
                </tr>
              ) : (
                mergedSubscribers.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3 font-mono text-[var(--admin-text)]">{s.email}</td>
                    <td className="p-3 text-[var(--admin-text)]">{s.name || '—'}</td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{s.source}</td>
                    <td className="p-3 font-mono text-[var(--admin-text-muted)]">{s.subscribedAt}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'Subscribed' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          saveSubs(subscribers.filter((item) => item.id !== s.id));
                          void onDeleteNewsletterSubscriber?.(s.id);
                        }}
                        className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Delete Subscriber"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 8. Website Customer Notes & Feedback
  if (activeRoute === 'website_customer_notes') {
    const saveNotes = (next: WebCustomerNote[]) => {
      setWebNotes(next);
      try {
        localStorage.setItem('alvina_website_cust_notes_v1', JSON.stringify(next));
      } catch {}
    };

    const handleAddNote = (e: React.FormEvent) => {
      e.preventDefault();
      if (!noteForm.customerName.trim() || !noteForm.note.trim()) return;
      saveNotes([
        {
          id: `wn-${Date.now()}`,
          customerName: noteForm.customerName.trim(),
          phone: noteForm.phone.trim() || '—',
          note: noteForm.note.trim(),
          tag: noteForm.tag,
          createdAt: new Date().toISOString().slice(0, 10),
        },
        ...webNotes,
      ]);
      setNoteForm({ customerName: '', phone: '', note: '', tag: 'VIP' });
    };

    return (
      <div className="space-y-6">
        <div className="px-5 py-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <StickyNote className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'ওয়েবসাইট ফিডব্যাক ও নোট' : 'Website Feedback & Notes'}</span>
          </h2>
        </div>

        {/* Storefront Customer Feedback Inbox */}
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#60A5FA]" />
              <span>Storefront Customer Feedback ({websiteCustomerFeedback.length})</span>
            </h3>
            <span className="text-[11px] font-mono text-amber-400 font-bold">
              {websiteCustomerFeedback.filter((f) => f.status === 'New').length} New
            </span>
          </div>
          {websiteCustomerFeedback.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
              No storefront customer feedback submissions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {websiteCustomerFeedback.map((fb) => (
                <div key={fb.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-[var(--admin-text)] text-sm">{fb.customerName}</span>
                      <span className="ml-2 font-mono text-[var(--admin-text-muted)]">{fb.customerPhone || fb.customerEmail || ''}</span>
                      <span className="ml-2 font-semibold text-[#60A5FA]">· {fb.subject}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          fb.status === 'Resolved'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : fb.status === 'Reviewed'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {fb.status}
                      </span>
                      {onSaveWebsiteCustomerFeedback && (
                        <select
                          value={fb.status}
                          onChange={(e) =>
                            onSaveWebsiteCustomerFeedback({
                              ...fb,
                              status: e.target.value as WebsiteCustomerFeedback['status'],
                              adminNote: feedbackDrafts[fb.id] ?? fb.adminNote,
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                        >
                          <option value="New">New</option>
                          <option value="Reviewed">Reviewed</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      )}
                    </div>
                  </div>
                  <p className="text-[var(--admin-text)]">{fb.message}</p>
                  <div className="flex gap-2">
                    <input
                      value={feedbackDrafts[fb.id] ?? fb.adminNote ?? ''}
                      onChange={(e) => setFeedbackDrafts((p) => ({ ...p, [fb.id]: e.target.value }))}
                      placeholder="Add internal admin note..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    />
                    {onSaveWebsiteCustomerFeedback && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveWebsiteCustomerFeedback({
                            ...fb,
                            status: fb.status === 'New' ? 'Reviewed' : fb.status,
                            adminNote: feedbackDrafts[fb.id] ?? fb.adminNote ?? '',
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                      >
                        Save Note
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleAddNote} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
          <input
            required
            value={noteForm.customerName}
            onChange={(e) => setNoteForm({ ...noteForm, customerName: e.target.value })}
            placeholder={isBn ? 'কাস্টমারের নাম *' : 'Customer Name *'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <input
            value={noteForm.phone}
            onChange={(e) => setNoteForm({ ...noteForm, phone: e.target.value })}
            placeholder={isBn ? 'ফোন নম্বর' : 'Phone'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
          />
          <select
            value={noteForm.tag}
            onChange={(e) => setNoteForm({ ...noteForm, tag: e.target.value as WebCustomerNote['tag'] })}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          >
            <option value="VIP">VIP</option>
            <option value="Size Preference">Size Preference</option>
            <option value="Delivery Instruction">Delivery Instruction</option>
            <option value="Follow-up">Follow-up</option>
          </select>
          <input
            required
            value={noteForm.note}
            onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
            placeholder={isBn ? 'নোট লিখুন *' : 'Note details *'}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
            {isBn ? 'নোট সেভ' : 'Add Note'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {webNotes.map((n) => (
            <div key={n.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--admin-text)] text-sm">{n.customerName} ({n.phone})</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">{n.tag}</span>
              </div>
              <p className="text-[var(--admin-text)]">{n.note}</p>
              <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)] pt-1">
                <span className="font-mono">{n.createdAt}</span>
                <button type="button" onClick={() => saveNotes(webNotes.filter((item) => item.id !== n.id))} className="text-rose-400 hover:underline cursor-pointer">
                  {isBn ? 'মুছুন' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 9. Website Product Catalog, Dress & Skincare Collections, Display Badges
  if (activeRoute === 'website_catalogue' || activeRoute === 'website_catalogue_mkt') {
    return (
      <WebsiteCatalogCollectionsView
        products={products}
        onSaveProductsBatch={onSaveProductsBatch}
        onSaveProduct={onSaveProduct}
        websiteCollections={websiteCollections}
        onSaveWebsiteCollections={onSaveWebsiteCollections}
        productDisplayConfig={productDisplayConfig}
        onSaveProductDisplayConfig={onSaveProductDisplayConfig}
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

  // 9a. Shop the Look Carousel & Pin Manager
  if (activeRoute === 'website_shop_the_look') {
    return (
      <WebsiteShopTheLookView
        shopLookConfig={shopLookConfig}
        onSaveShopLookConfig={onSaveShopLookConfig}
        products={products}
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

  // 9b. Website Offers & Coupons
  if (activeRoute === 'website_offers') {
    return (
      <WebsiteOffersCouponsView
        offerCampaigns={offerCampaigns}
        onSaveOfferCampaigns={onSaveOfferCampaigns}
        coupons={coupons}
        onSaveCouponsBatch={onSaveCouponsBatch}
        onSaveCoupon={onSaveCoupon}
        products={products}
        dynamicCategories={dynamicCategories}
        membershipTiers={membershipTiers}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 9c. Membership Tiers & Loyalty Points
  if (activeRoute === 'website_membership') {
    return (
      <WebsiteMembershipLoyaltyView
        membershipTiers={membershipTiers}
        onSaveMembershipTiers={onSaveMembershipTiers}
        loyaltyRules={loyaltyRules}
        onSaveLoyaltyRules={onSaveLoyaltyRules}
        registeredCustomers={registeredCustomers}
        onSaveRegisteredCustomers={onSaveRegisteredCustomers}
        orders={orders}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 9d. Wishlist is integrated directly inside Cart & Wishlist (website_cart_products)

  // 9e. Website Affiliates & Marketing Referrals (reuses WebsiteAffiliateManagerView + shared CRM Referral summary)
  if (activeRoute === 'website_affiliates' || activeRoute === 'marketing_referrals' || activeRoute === 'affiliates') {
    const pendingRewards = referralRewards.filter((r) => r.status === 'Pending').length;
    const totalReferralRev = referralRewards
      .filter((r) => r.status === 'Approved')
      .reduce((s, r) => s + Number(r.orderAmount || 0), 0);

    return (
      <div className="space-y-5">
        {activeRoute === 'marketing_referrals' && (
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'কাস্টমার রেফারেল প্রোগ্রাম ও অ্যাফিলিয়েটস' : 'Customer Referral Program & Affiliates'}
              </div>
              <div className="text-xs text-[var(--admin-text-muted)]">
                Shared CRM referral ledger ({referrers.length} referrers · {referralRewards.length} tracked rewards · {pendingRewards} pending · ৳{totalReferralRev.toLocaleString()} approved order revenue · {referralConfig?.isEnabled ? 'Program Active' : 'Program Paused'}).
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('referral_management')}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#EC4899]/50 text-xs font-bold text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'CRM রেফারেল লেজার খুলুন' : 'Open CRM Referral Ledger'}
            </button>
          </div>
        )}
        <WebsiteAffiliateManagerView
          affiliateConfig={affiliateConfig}
          onSaveAffiliateConfig={onSaveAffiliateConfig}
          affiliates={affiliates}
          affiliateCommissions={affiliateCommissions}
          affiliatePayouts={affiliatePayouts}
          onProcessAffiliatePayout={onProcessAffiliatePayout}
          products={products}
          dynamicCategories={dynamicCategories}
          onNotify={onNotify}
          lang={lang}
        />
      </div>
    );
  }

  // 9f. Website Payments, Multi-Bank Accounts, Bank Verification & Delivery
  if (activeRoute === 'website_payments_delivery') {
    return (
      <WebsitePaymentsDeliveryView
        paymentConfig={paymentConfig}
        onSavePaymentConfig={onSavePaymentConfig}
        deliveryConfig={deliveryConfig}
        onSaveDeliveryConfig={onSaveDeliveryConfig}
        bankMfsAccounts={bankMfsAccounts}
        onSaveBankMfsAccounts={onSaveBankMfsAccounts}
        orders={orders}
        onVerifyBankTransfer={onVerifyBankTransfer}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 9g. Website Notifications & Consent Policy
  if (activeRoute === 'website_notifications') {
    return (
      <WebsiteSupportNotificationsSeoView
        initialMode="notifications"
        websiteCustomerMessages={websiteCustomerMessages}
        onSaveWebsiteCustomerMessages={onSaveWebsiteCustomerMessages}
        websiteNotificationSettings={websiteNotificationSettings}
        onSaveWebsiteNotificationSettings={onSaveWebsiteNotificationSettings}
        websiteNotificationLogs={websiteNotificationLogs}
        searchQueryLogs={searchQueryLogs}
        products={products}
        onSaveProductsBatch={onSaveProductsBatch}
        websiteCollections={websiteCollections}
        config={config}
        userName={userName}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 9h. Website SEO & Live Search Analytics
  if (activeRoute === 'website_seo_search') {
    return (
      <WebsiteSupportNotificationsSeoView
        initialMode="seo_search"
        websiteCustomerMessages={websiteCustomerMessages}
        onSaveWebsiteCustomerMessages={onSaveWebsiteCustomerMessages}
        websiteNotificationSettings={websiteNotificationSettings}
        onSaveWebsiteNotificationSettings={onSaveWebsiteNotificationSettings}
        websiteNotificationLogs={websiteNotificationLogs}
        searchQueryLogs={searchQueryLogs}
        products={products}
        onSaveProductsBatch={onSaveProductsBatch}
        websiteCollections={websiteCollections}
        config={config}
        userName={userName}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 10. Website Storefront Quick Settings (with inline Domains & SSL view — zero cross-submenu jumps)
  if (activeRoute === 'website_settings') {
    const primarySite = websites[0];
    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[var(--admin-text)]" />
              <span>{isBn ? 'ওয়েবসাইট সেটিংস' : 'Website Settings'}</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWebsiteSettingsTab('general')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                websiteSettingsTab === 'general'
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              {isBn ? 'সাধারণ সেটিংস' : 'General Settings'}
            </button>
            <button
              type="button"
              onClick={() => setWebsiteSettingsTab('domains')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                websiteSettingsTab === 'domains'
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              {isBn ? 'ডোমেইন ও SSL' : 'Domains & SSL'}
            </button>
          </div>
        </div>

        {websiteSettingsTab === 'domains' ? (
          <WebsiteCmsFullView
            initialSection="website_domains"
            websites={websites}
            products={products}
            orders={orders}
            landings={landings}
            coupons={coupons}
            leads={effectiveLeads}
            homepageSections={homepageSections}
            reviews={reviews}
            promotionalBanners={promotionalBanners}
            onSavePromotionalBanners={onSavePromotionalBanners}
            sizeGuides={sizeGuides}
            registeredCustomers={registeredCustomers}
            guestCartSessions={guestCartSessions}
            offerCampaigns={offerCampaigns}
            membershipTiers={membershipTiers}
            affiliateCommissions={affiliateCommissions}
            bankMfsAccounts={bankMfsAccounts}
            shopLookConfig={shopLookConfig}
            websiteCollections={websiteCollections}
            deliveryConfig={deliveryConfig}
            paymentConfig={paymentConfig}
            productDisplayConfig={productDisplayConfig}
            storeId={storeId}
            onCustomerRegistered={onCustomerRegistered}
            onCartSessionUpdated={onCartSessionUpdated}
            onNewsletterSubscribed={onNewsletterSubscribed}
            onSaveHomepageSections={onSaveHomepageSections}
            onSaveWebsite={onSaveWebsite}
            onSaveOrder={onSaveOrder}
            userRole={userRole}
            lang={lang}
          />
        ) : (

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {websites.map((site) => (
            <div key={site.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[var(--admin-text)]">{site.name}</h3>
                  <div className="text-[#60A5FA] font-mono">{site.url}</div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${site.status === 'Active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {site.status}
                </span>
              </div>
              <div className="text-[var(--admin-text-muted)]">
                {isBn ? 'ভেরিফিকেশন:' : 'Verified:'} {site.isVerified ? 'SSL Verified' : 'Standard'} • {isBn ? 'স্টোর:' : 'Store:'} {config.storeName || 'ALVINA'}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => onSaveWebsite({ ...site, status: site.status === 'Active' ? 'Inactive' : 'Active' })}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-semibold cursor-pointer"
                >
                  {site.status === 'Active' ? (isBn ? 'নিষ্ক্রিয় করুন' : 'Set Inactive') : (isBn ? 'সক্রিয় করুন' : 'Activate')}
                </button>
              </div>
            </div>
          ))}
          {!primarySite && (
            <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
              {isBn ? 'কোনো ওয়েবসাইট কনফিগার করা নেই' : 'No storefronts registered.'}
            </div>
          )}
        </div>
        )}
      </div>
    );
  }

  // 11. Marketing Menu — 1. Overview & 10. Analytics (reusing CrmMarketingView + real funnel/attribution)
  if (
    activeRoute === 'marketing_dashboard' ||
    activeRoute === 'marketing_overview' ||
    activeRoute === 'marketing' ||
    activeRoute === 'marketing_analytics'
  ) {
    return (
      <MarketingOverviewAnalyticsView
        mode={activeRoute === 'marketing_analytics' ? 'analytics' : 'overview'}
        customers={customers}
        registeredCustomers={registeredCustomers}
        orders={orders}
        coupons={coupons}
        flashSales={flashSales}
        giftCards={giftCards}
        loyalty={loyalty}
        affiliates={affiliates}
        affiliateCommissions={affiliateCommissions}
        campaigns={campaigns}
        offerCampaigns={offerCampaigns}
        automations={marketingAutomations}
        audiences={marketingAudiences}
        emailCampaigns={marketingEmailCampaigns}
        forms={marketingForms}
        channels={marketingChannels}
        newsletterSubscribers={newsletterSubscribers}
        guestCartSessions={guestCartSessions}
        landings={landings}
        landingAnalyticsEvents={landingAnalyticsEvents}
        pixels={pixels}
        externalConnections={externalConnections}
        tickets={tickets}
        onToggleBlacklist={onToggleBlacklist}
        onSaveCoupon={onSaveCoupon}
        onSaveCampaign={onSaveCampaign}
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

  // 11b. Marketing Menu — 2. Campaigns (all 13 campaign types + Flash Sales / Gift Cards / Loyalty)
  if (
    activeRoute === 'discount_campaigns' ||
    activeRoute === 'campaigns' ||
    activeRoute === 'marketing_campaigns' ||
    activeRoute === 'flashSales' ||
    activeRoute === 'giftCards' ||
    activeRoute === 'loyalty'
  ) {
    const initialSectionTab: 'campaigns' | 'flashSales' | 'giftCards' | 'loyalty' =
      activeRoute === 'flashSales'
        ? 'flashSales'
        : activeRoute === 'giftCards'
        ? 'giftCards'
        : activeRoute === 'loyalty'
        ? 'loyalty'
        : 'campaigns';
    return (
      <MarketingCampaignsView
        campaigns={campaigns}
        onSaveCampaign={onSaveCampaign}
        offerCampaigns={offerCampaigns}
        onSaveOfferCampaigns={onSaveOfferCampaigns}
        coupons={coupons}
        flashSales={flashSales}
        giftCards={giftCards}
        loyalty={loyalty}
        affiliates={affiliates}
        customers={customers}
        orders={orders}
        products={products}
        dynamicCategories={dynamicCategories}
        audiences={marketingAudiences}
        staff={staff}
        tickets={tickets}
        onToggleBlacklist={onToggleBlacklist}
        onSaveCoupon={onSaveCoupon}
        onSaveFlashSale={onSaveFlashSale}
        onUpdateFlashSale={onUpdateFlashSale}
        onDeleteFlashSale={onDeleteFlashSale}
        onSaveGiftCard={onSaveGiftCard}
        onUpdateGiftCard={onUpdateGiftCard}
        onSaveLoyalty={onSaveLoyalty}
        onNavigate={onNavigate}
        onNotify={onNotify}
        initialSectionTab={initialSectionTab}
        lang={lang}
      />
    );
  }

  // 11c. Marketing Menu — 4. Automations
  if (activeRoute === 'marketing_automations' || activeRoute === 'automations') {
    return (
      <MarketingAutomationsView
        automations={marketingAutomations}
        onSaveAutomations={onSaveMarketingAutomations}
        audiences={marketingAudiences}
        coupons={coupons}
        customers={customers}
        registeredCustomers={registeredCustomers}
        orders={orders}
        guestCartSessions={guestCartSessions}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 11d. Marketing Menu — 5. Audiences
  if (activeRoute === 'marketing_audiences' || activeRoute === 'audiences') {
    return (
      <MarketingAudiencesView
        audiences={marketingAudiences}
        onSaveAudiences={onSaveMarketingAudiences}
        customers={customers}
        registeredCustomers={registeredCustomers}
        customerGroups={customerGroups}
        customerSegments={customerSegments}
        orders={orders}
        guestCartSessions={guestCartSessions}
        newsletterSubscribers={newsletterSubscribers}
        products={products}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 11e. Marketing Menu — 6. Email (Campaign Builder + Shared Newsletter Subscribers)
  if (
    activeRoute === 'marketing_newsletter' ||
    activeRoute === 'marketing_email' ||
    activeRoute === 'email_marketing'
  ) {
    return (
      <MarketingEmailView
        emailCampaigns={marketingEmailCampaigns}
        onSaveEmailCampaigns={onSaveMarketingEmailCampaigns}
        audiences={marketingAudiences}
        coupons={coupons}
        products={products}
        customers={customers}
        registeredCustomers={registeredCustomers}
        customerGroups={customerGroups}
        customerSegments={customerSegments}
        orders={orders}
        guestCartSessions={guestCartSessions}
        newsletterSubscribers={newsletterSubscribers}
        config={config}
        storeId={storeId}
        onNewsletterSubscribed={onNewsletterSubscribed}
        onDeleteNewsletterSubscriber={onDeleteNewsletterSubscriber}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 11f. Marketing Menu — 8. Forms
  if (activeRoute === 'marketing_forms' || activeRoute === 'forms') {
    return (
      <MarketingFormsView
        forms={marketingForms}
        onSaveForms={onSaveMarketingForms}
        audiences={marketingAudiences}
        coupons={coupons}
        storeId={storeId}
        onNewsletterSubscribed={onNewsletterSubscribed}
        onSaveWebsiteLead={onSaveWebsiteLead}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 11g. Marketing Menu — 9. Ads & Channels
  if (
    activeRoute === 'marketing_channels' ||
    activeRoute === 'ads_channels' ||
    activeRoute === 'marketing_ads_channels'
  ) {
    return (
      <MarketingChannelsView
        channels={marketingChannels}
        onSaveChannels={onSaveMarketingChannels}
        pixels={pixels}
        externalConnections={externalConnections}
        websites={websites}
        landings={landings}
        campaigns={campaigns}
        orders={orders}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 11h. Marketing Menu — 11. Calendar
  if (activeRoute === 'marketing_calendar' || activeRoute === 'calendar') {
    return (
      <MarketingCalendarView
        campaigns={campaigns}
        onSaveCampaign={onSaveCampaign}
        offerCampaigns={offerCampaigns}
        flashSales={flashSales}
        coupons={coupons}
        emailCampaigns={marketingEmailCampaigns}
        automations={marketingAutomations}
        calendarReminders={marketingCalendarReminders}
        onSaveCalendarReminders={onSaveMarketingCalendarReminders}
        staff={staff}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 11i. Marketing Menu — 12. Reports
  if (activeRoute === 'marketing_reports') {
    return (
      <MarketingReportsView
        campaigns={campaigns}
        coupons={coupons}
        emailCampaigns={marketingEmailCampaigns}
        affiliates={affiliates}
        referralRewards={referralRewards}
        automations={marketingAutomations}
        audiences={marketingAudiences}
        forms={marketingForms}
        orders={orders}
        products={products}
        dynamicCategories={dynamicCategories}
        newsletterSubscribers={newsletterSubscribers}
        registeredCustomers={registeredCustomers}
        customers={customers}
        customerGroups={customerGroups}
        customerSegments={customerSegments}
        guestCartSessions={guestCartSessions}
        landingAnalyticsEvents={landingAnalyticsEvents}
        savedMarketingReports={savedMarketingReports}
        onSaveMarketingReports={onSaveSavedMarketingReports}
        userName={userName}
        userRole={userRole}
        staffGrantedPermissions={staffGrantedPermissions}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 12a. Website Overview (Direct KPI & Performance Dashboard — no CMS status/shortcut bar)
  if (
    activeRoute === 'website_overview' ||
    activeRoute === 'websites' ||
    activeRoute === 'theme'
  ) {
    return renderWebsiteOverview();
  }

  // 12b. Focused Website CMS Editors (Branding, Banners, Content Pages, Domains, etc.)
  if (
    [
      'website_domains',
      'homepage_management',
      'website_header',
      'website_navigation',
      'banners_sliders',
      'website_content',
      'website_pages',
      'website_policies',
      'category_page_design',
      'product_page_design',
      'checkout_design',
      'website_footer',
      'seo_management',
      'site_assets',
      'website_preview',
      'publishing_history',
    ].includes(activeRoute)
  ) {
    const resolvedSection = activeRoute === 'website_pages' ? 'website_content' : activeRoute;
    return (
      <WebsiteCmsFullView
        initialSection={resolvedSection}
        websites={websites}
        products={products}
        orders={orders}
        landings={landings}
        coupons={coupons}
        leads={effectiveLeads}
        homepageSections={homepageSections}
        reviews={reviews}
        promotionalBanners={promotionalBanners}
        onSavePromotionalBanners={onSavePromotionalBanners}
        sizeGuides={sizeGuides}
        registeredCustomers={registeredCustomers}
        guestCartSessions={guestCartSessions}
        offerCampaigns={offerCampaigns}
        membershipTiers={membershipTiers}
        affiliateCommissions={affiliateCommissions}
        bankMfsAccounts={bankMfsAccounts}
        shopLookConfig={shopLookConfig}
        websiteCollections={websiteCollections}
        deliveryConfig={deliveryConfig}
        paymentConfig={paymentConfig}
        productDisplayConfig={productDisplayConfig}
        storeId={storeId}
        onCustomerRegistered={onCustomerRegistered}
        onCartSessionUpdated={onCartSessionUpdated}
        onNewsletterSubscribed={onNewsletterSubscribed}
        onSaveHomepageSections={onSaveHomepageSections}
        onSaveWebsite={onSaveWebsite}
        onSaveOrder={onSaveOrder}
        userRole={userRole}
        lang={lang}
      />
    );
  }

  // 13a. Website Cart & Wishlist (Unified inside Cart menu)
  if (
    activeRoute === 'website_cart_products' ||
    activeRoute === 'abandoned_carts' ||
    activeRoute === 'website_wishlist'
  ) {
    const deriveStatus = (sess: GuestCartSession): CartStatusType => {
      if (sess.cartStatus) return sess.cartStatus;
      if (sess.activityType === 'Converted') return 'Converted to Order';
      if (sess.activityType === 'Cleared') return 'Cleared Cart';
      if (sess.activityType === 'Expired') return 'Expired Cart';
      return 'Active Cart';
    };
    const filteredCartSessions = guestCartSessions.filter(
      (sess) => cartStatusFilter === 'All' || deriveStatus(sess) === cartStatusFilter
    );
    const totalWishlisted = registeredCustomers.reduce(
      (sum, c) => sum + (c.wishlistProductIds?.length || 0),
      0
    );

    return (
      <div className="space-y-5">
        <div className="px-5 py-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {cartViewTab === 'wishlist' ? (
              <Heart className="w-5 h-5 text-[var(--admin-text)]" />
            ) : (
              <ShoppingCart className="w-5 h-5 text-[var(--admin-text)]" />
            )}
            <span>{isBn ? 'কার্ট ও উইশলিস্ট' : 'Cart & Wishlist'}</span>
          </h2>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setCartViewTab('carts')}
              className={`px-3.5 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                cartViewTab === 'carts'
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>{isBn ? `কার্ট (${guestCartSessions.length})` : `Cart (${guestCartSessions.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setCartViewTab('wishlist')}
              className={`px-3.5 py-2 rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                cartViewTab === 'wishlist'
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>{isBn ? `উইশলিস্ট (${totalWishlisted})` : `Wishlist (${totalWishlisted})`}</span>
            </button>
          </div>
        </div>

        {cartViewTab === 'carts' ? (
          <>
            <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
              <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-[var(--admin-text)]" />
                  <span>{isBn ? 'কার্ট সেশনসমূহ' : 'Cart Sessions'}</span>
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {(['All', 'Active Cart', 'Abandoned Cart', 'Converted to Order', 'Cleared Cart', 'Expired Cart'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCartStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                        cartStatusFilter === st
                          ? 'bg-[#0F2342] text-white keep-white'
                          : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                    <tr>
                      <th className="p-3">Cart ID & Visitor</th>
                      <th className="p-3">IP & Device</th>
                      <th className="p-3">Cart Products</th>
                      <th className="p-3 text-right">Cart Total</th>
                      <th className="p-3">Cart Status</th>
                      <th className="p-3">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {filteredCartSessions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                          {isBn ? 'কোনো কার্ট সেশন পাওয়া যায়নি।' : 'No cart sessions found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredCartSessions.map((sess) => {
                        const statusLabel = deriveStatus(sess);
                        return (
                          <tr key={sess.id} className="hover:bg-[var(--admin-soft-bg)]">
                            <td className="p-3">
                              <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5 flex-wrap">
                                <span>{sess.customerName || 'Guest Visitor'}</span>
                                {sess.isCheckoutDraft && statusLabel !== 'Converted to Order' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider">
                                    Checkout Draft
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                                {sess.cartId || sess.id} · {sess.customerPhone || sess.customerEmail || sess.sessionId}
                              </div>
                              {(sess.customerAddress || sess.district || sess.area) && (
                                <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate max-w-[260px]">
                                  {[sess.customerAddress, sess.area, sess.district].filter(Boolean).join(', ')}
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-[var(--admin-text-muted)]">
                              <div className="font-mono text-[11px]">{sess.ipAddress}</div>
                              <div className="text-[11px]">{sess.device} · {sess.browser}</div>
                              {(sess.deliveryZone || sess.paymentMethod) && (
                                <div className="text-[10px] text-[var(--admin-text)] mt-0.5">
                                  {[sess.deliveryZone, sess.paymentMethod].filter(Boolean).join(' · ')}
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-[var(--admin-text)]">
                              <div>
                                {sess.items.length === 0
                                  ? statusLabel === 'Converted to Order'
                                    ? `Order #${sess.relatedOrderId || 'Saved'}`
                                    : 'Empty'
                                  : sess.items.map((it) => `${it.name} (${it.size || 'Std'}) ×${it.qty}`).join(', ')}
                              </div>
                              {sess.note && (
                                <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 italic truncate max-w-[240px]">
                                  Note: {sess.note}
                                </div>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono font-bold text-[var(--admin-text)]">
                              ৳{(sess.cartTotal || 0).toLocaleString()}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                                {statusLabel}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                              {(sess.updatedAt || sess.timestamp || '').slice(0, 16).replace('T', ' ')}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <WebsiteWishlistCartsView
              initialTab="carts"
              hideHeader={true}
              registeredCustomers={registeredCustomers}
              products={products}
              guestCartSessions={guestCartSessions}
              orders={orders}
              coupons={coupons}
              config={config}
              onNotify={onNotify}
              lang={lang}
            />
          </>
        ) : (
          <WebsiteWishlistCartsView
            initialTab="wishlist"
            hideHeader={true}
            registeredCustomers={registeredCustomers}
            products={products}
            guestCartSessions={guestCartSessions}
            orders={orders}
            coupons={coupons}
            config={config}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 13b. Website Messages, Support Inquiries & Leads ONLY
  if (
    activeRoute === 'social_inbox' ||
    activeRoute === 'website_leads' ||
    activeRoute === 'websiteLeads'
  ) {
    return (
      <div className="space-y-6">
        <WebsiteSupportNotificationsSeoView
          initialMode="support"
          websiteCustomerMessages={websiteCustomerMessages}
          onSaveWebsiteCustomerMessages={onSaveWebsiteCustomerMessages}
          websiteNotificationSettings={websiteNotificationSettings}
          onSaveWebsiteNotificationSettings={onSaveWebsiteNotificationSettings}
          websiteNotificationLogs={websiteNotificationLogs}
          searchQueryLogs={searchQueryLogs}
          products={products}
          onSaveProductsBatch={onSaveProductsBatch}
          websiteCollections={websiteCollections}
          config={config}
          userName={userName}
          onNotify={onNotify}
          lang={lang}
        />

        <WebsiteLeadsView
          leads={effectiveLeads}
          onSaveLead={(lead) => {
            saveLeads([lead, ...effectiveLeads.filter((l) => l.id !== lead.id)]);
            onSaveWebsiteLead?.(lead);
          }}
          onDeleteLead={(id) => {
            saveLeads(effectiveLeads.filter((l) => l.id !== id));
          }}
          websiteCustomerFeedback={websiteCustomerFeedback}
          onSaveWebsiteCustomerFeedback={onSaveWebsiteCustomerFeedback}
        />
      </div>
    );
  }

  // 14. Promo Codes & Coupons (reuses existing Promo Code engine cleanly)
  if (
    [
      'promo_codes_coupons',
      'coupons',
      'sms_marketing',
    ].includes(activeRoute)
  ) {
    const initialTab: 'coupons' | 'marketing' =
      activeRoute === 'promo_codes_coupons' || activeRoute === 'coupons' ? 'coupons' : 'marketing';
    return (
      <CrmMarketingView
        customers={customers}
        orders={orders}
        coupons={coupons}
        flashSales={flashSales}
        giftCards={giftCards}
        loyalty={loyalty}
        affiliates={affiliates}
        campaigns={campaigns}
        tickets={tickets}
        onToggleBlacklist={onToggleBlacklist}
        onSaveCoupon={onSaveCoupon}
        onSaveCampaign={onSaveCampaign}
        initialTab={initialTab}
        lang={lang}
      />
    );
  }

  // Default Fallback: Clean Website Overview Analytics
  return renderWebsiteOverview();
  };

  return <>{renderRouteContent()}</>;
};
