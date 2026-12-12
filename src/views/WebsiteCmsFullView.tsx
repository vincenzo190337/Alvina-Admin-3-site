import React, { useEffect, useMemo, useState } from 'react';
import {
  Globe,
  Layout,
  Sliders,
  Menu,
  Image as ImageIcon,
  FileText,
  Shield,
  Layers,
  ShoppingBag,
  CreditCard,
  Search,
  ExternalLink,
  Save,
  CheckCircle2,
  RefreshCw,
  Plus,
  Trash2,
  Sparkles,
  Eye,
  EyeOff,
  Check,
  Copy,
  Edit3,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Calendar,
  Archive,
  Send,
  AlertTriangle,
  Download,
  Lock,
  X,
} from 'lucide-react';
import {
  Website,
  Product,
  HomepageSectionConfig,
  CustomerReview,
  Order,
  PromoCode,
  LandingPage,
  WebsiteLead,
  Language,
  ContentPublishStatus,
  PromotionalBannerItem,
  SizeGuideEntry,
  RegisteredWebCustomer,
  GuestCartSession,
  NewsletterSubscriber,
  ShopLookConfig,
  WebsiteCollection,
  MembershipTier,
  WebsiteOfferCampaign,
  AffiliateCommissionRecord,
  BankMfsAccount,
  WebsiteDeliveryConfig,
  WebsitePaymentConfig,
  ProductDisplayConfig,
} from '../types';
import {
  getDefaultWebsiteCmsState,
  getWebsiteCmsState,
  saveWebsiteCmsState,
  WebsiteCmsState,
  WebsiteBanner,
  WebsiteCmsPage,
  WebsiteMenuItem,
  WebsiteAssetItem,
} from '../services/website/websiteCmsService';
import { MediaPickerModal } from '../components/media/MediaPickerModal';
import { PublicStorefrontViewer } from '../components/storefront/PublicStorefrontViewer';
import { sounds } from '../utils/soundEffects';
import { toastManager } from '../services/notifications/toastManager';
import { permissionService } from '../services/permissions/permissionsService';
import { sanitizeHtml, sanitizeUrl } from '../services/security/securityService';
import {
  WORKFLOW_STATUSES,
  normalizeWorkflowStatus,
  validateBeforePublish,
  recordStructuredVersion,
  buildPreviewUrl,
} from '../services/publishing/publishingService';

interface WebsiteCmsFullViewProps {
  initialSection?: string;
  websites: Website[];
  products: Product[];
  orders?: Order[];
  landings?: LandingPage[];
  coupons?: PromoCode[];
  leads?: WebsiteLead[];
  homepageSections?: HomepageSectionConfig[];
  reviews?: CustomerReview[];
  promotionalBanners?: PromotionalBannerItem[];
  onSavePromotionalBanners?: (next: PromotionalBannerItem[]) => void;
  sizeGuides?: SizeGuideEntry[];
  registeredCustomers?: RegisteredWebCustomer[];
  guestCartSessions?: GuestCartSession[];
  offerCampaigns?: WebsiteOfferCampaign[];
  membershipTiers?: MembershipTier[];
  affiliateCommissions?: AffiliateCommissionRecord[];
  bankMfsAccounts?: BankMfsAccount[];
  shopLookConfig?: ShopLookConfig;
  websiteCollections?: WebsiteCollection[];
  deliveryConfig?: WebsiteDeliveryConfig;
  paymentConfig?: WebsitePaymentConfig;
  productDisplayConfig?: ProductDisplayConfig;
  storeId?: string;
  onCustomerRegistered?: (customer: RegisteredWebCustomer) => void;
  onCartSessionUpdated?: (session: GuestCartSession) => void;
  onNewsletterSubscribed?: (subscriber: NewsletterSubscriber) => void;
  onSaveHomepageSections?: (sections: HomepageSectionConfig[]) => void;
  onSaveWebsite: (website: Website) => void;
  onSaveOrder?: (order: Order) => void;
  onNavigate?: (pageId: string) => void;
  userRole?: string;
  lang?: Language;
}

export const WebsiteCmsFullView: React.FC<WebsiteCmsFullViewProps> = ({
  initialSection = 'website_overview',
  websites,
  products,
  orders = [],
  landings = [],
  coupons = [],
  leads = [],
  homepageSections = [],
  reviews = [],
  promotionalBanners = [],
  onSavePromotionalBanners,
  sizeGuides = [],
  registeredCustomers = [],
  guestCartSessions = [],
  offerCampaigns = [],
  membershipTiers = [],
  affiliateCommissions = [],
  bankMfsAccounts = [],
  shopLookConfig,
  websiteCollections = [],
  deliveryConfig,
  paymentConfig,
  productDisplayConfig,
  storeId,
  onCustomerRegistered,
  onCartSessionUpdated,
  onNewsletterSubscribed,
  onSaveHomepageSections,
  onSaveWebsite,
  onSaveOrder,
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const canEditHomepage = permissionService.hasPermission(userRole, 'edit_homepage');
  const canManagePages = permissionService.hasPermission(userRole, 'manage_website_pages');
  const canPublishWebsite = permissionService.hasPermission(userRole, 'publish_website');
  const canManageNav = permissionService.hasPermission(userRole, 'manage_navigation');
  const canEditProductDesign = permissionService.hasPermission(userRole, 'edit_product_page_design');
  const canManageSeo = permissionService.hasPermission(userRole, 'manage_seo');
  const canRestoreVersion = permissionService.hasPermission(userRole, 'restore_previous_versions');

  const [activeSection, setActiveSection] = useState<string>(initialSection);
  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  const [cms, setCms] = useState<WebsiteCmsState>(() => getWebsiteCmsState());
  const [isPublicWebsiteOpen, setIsPublicWebsiteOpen] = useState(false);

  const showCmsToast = (msg: string, isError = false) => {
    if (isError) {
      toastManager.error(msg);
    } else {
      toastManager.success(msg);
    }
  };

  // Reusable MediaPicker targeting any field
  const [mediaTarget, setMediaTarget] = useState<{
    onPicked: (url: string, name?: string) => void;
    folder?: 'Products' | 'Banners' | 'Pages' | 'Logos' | 'Landing Pages';
  } | null>(null);

  const updateCms = (updater: (prev: WebsiteCmsState) => WebsiteCmsState, notify?: string) => {
    setCms((prev) => {
      const next = updater(prev);
      saveWebsiteCmsState(next);
      return next;
    });
    if (notify) {
      sounds.playCashRegister();
      showCmsToast(notify, false);
    }
  };

  const pushHistory = (
    prevState: WebsiteCmsState,
    pageLabel: string,
    prevSummary: string,
    pubSummary: string
  ): WebsiteCmsState['history'] => {
    const verNum = (3.2 + (prevState.history.length + 1) * 0.1).toFixed(1);
    return [
      {
        id: `wh-${Date.now()}`,
        page: pageLabel,
        version: `v${verNum}`,
        editor: userRole,
        date: new Date().toLocaleString('en-GB', { hour12: true }),
        previousVersionSummary: prevSummary,
        publishedVersionSummary: pubSummary,
        snapshot: {
          homepagePublishedSections: prevState.homepagePublishedSections,
          header: prevState.header,
          footer: prevState.footer,
        },
      },
      ...prevState.history,
    ];
  };

  // --- Sub-state for Domains (4.2) ---
  const [newDomainInput, setNewDomainInput] = useState('');
  const [redirectFrom, setRedirectFrom] = useState('');
  const [redirectTo, setRedirectTo] = useState('');
  const [redirectCode, setRedirectCode] = useState<301 | 302>(301);

  // --- Sub-state for Homepage Builder (4.3) ---
  const [editingHomeSectionId, setEditingHomeSectionId] = useState<string | null>(
    cms.homepageDraftSections[0]?.id || null
  );
  const [dragSecIdx, setDragSecIdx] = useState<number | null>(null);
  const editingHomeSection = cms.homepageDraftSections.find((s) => s.id === editingHomeSectionId) || null;

  // --- Sub-state for Navigation (4.5) ---
  const [activeMenuType, setActiveMenuType] = useState<WebsiteMenuItem['menuType']>('Main Menu');
  const [newMenuForm, setNewMenuForm] = useState({
    label: '',
    link: '/category/three-piece',
    linkType: 'internal' as 'internal' | 'external',
    style: 'Link' as WebsiteMenuItem['style'],
    parentId: '' as string,
  });

  // --- Sub-state for Banners (4.6) ---
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerForm, setBannerForm] = useState<Omit<WebsiteBanner, 'id'>>({
    title: '',
    subtitle: '',
    buttonText: 'Shop Now',
    link: '/category/three-piece',
    desktopImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    mobileImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    startDate: '2026-11-13',
    endDate: '2026-12-31',
    position: 'Hero Main',
    sortOrder: 1,
    status: 'Draft',
  });
  const [previewBanner, setPreviewBanner] = useState<WebsiteBanner | null>(null);

  const [promoBannerForm, setPromoBannerForm] = useState<Omit<PromotionalBannerItem, 'id'>>({
    placement: 'header_offer',
    targetPage: 'all',
    title: '',
    subtitle: '',
    badgeText: 'EID OFFER',
    imageUrl: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    ctaLabel: 'Shop Offer',
    ctaLink: '/category/all',
    discountText: 'Flat 15% Off',
    isActive: true,
    sortOrder: 1,
    storeId,
  });

  // --- Sub-state for Pages & Content (4.7) ---
  const [editingPageId, setEditingPageId] = useState<string>(cms.pages[0]?.id || '');
  const activeCmsPage = cms.pages.find((p) => p.id === editingPageId) || cms.pages[0] || null;
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageType, setNewPageType] = useState<WebsiteCmsPage['type']>('Custom Page');
  const [pagePreviewOpen, setPagePreviewOpen] = useState(false);

  // --- Sub-state for Policies (4.8) ---
  const [policyLangTab, setPolicyLangTab] = useState<'bn' | 'en'>('bn');

  // --- Sub-state for Product Page Design (4.10) ---
  const [templatePreviewProductId, setTemplatePreviewProductId] = useState<number>(products[0]?.id || 1);

  // --- Sub-state for SEO (4.13) ---
  const [seoTab, setSeoTab] = useState<'global' | 'page' | 'product' | 'category' | 'sitemap' | 'schema' | 'redirects' | 'broken'>('global');
  const [seoProductId, setSeoProductId] = useState<number>(products[0]?.id || 1);

  // --- Sub-state for Site Assets (4.14) ---
  const [assetFilter, setAssetFilter] = useState<'All' | WebsiteAssetItem['assetType']>('All');
  const [assetSearch, setAssetSearch] = useState('');
  const [newAssetForm, setNewAssetForm] = useState({
    name: '',
    assetType: 'Image' as WebsiteAssetItem['assetType'],
    url: '',
    licenseNote: '',
  });
  const [assetPreview, setAssetPreview] = useState<WebsiteAssetItem | null>(null);

  const brandingInternalTabs = [
    { id: 'website_header', labelBn: 'হেডার ও লোগো', labelEn: 'Header & Branding', icon: Sliders },
    { id: 'website_navigation', labelBn: 'ন্যাভিগেশন মেনু', labelEn: 'Navigation Menu', icon: Menu },
    { id: 'homepage_management', labelBn: 'হোমপেজ লেআউট', labelEn: 'Homepage Layout', icon: Layout },
    { id: 'website_footer', labelBn: 'ফুটার', labelEn: 'Footer', icon: FileText },
    { id: 'category_page_design', labelBn: 'ক্যাটাগরি ডিজাইন', labelEn: 'Category Design', icon: Layers },
    { id: 'product_page_design', labelBn: 'প্রোডাক্ট টেমপ্লেট', labelEn: 'Product Template', icon: ShoppingBag },
    { id: 'site_assets', labelBn: 'সাইট এসেটস', labelEn: 'Site Assets', icon: Sparkles },
  ];

  const contentPagesInternalTabs = [
    { id: 'website_content', labelBn: 'পেজ ও কন্টেন্ট', labelEn: 'Content Pages', icon: FileText },
    { id: 'website_policies', labelBn: 'পলিসি (BN/EN)', labelEn: 'Policies (BN/EN)', icon: Shield },
    { id: 'publishing_history', labelBn: 'পাবলিশ হিস্টোরি', labelEn: 'Publish History', icon: RefreshCw },
  ];

  const scopedInternalTabs =
    initialSection === 'website_header' ||
    initialSection === 'website_navigation' ||
    initialSection === 'homepage_management' ||
    initialSection === 'website_footer' ||
    initialSection === 'category_page_design' ||
    initialSection === 'product_page_design' ||
    initialSection === 'site_assets'
      ? brandingInternalTabs
      : initialSection === 'website_content' ||
        initialSection === 'website_pages' ||
        initialSection === 'website_policies' ||
        initialSection === 'publishing_history'
      ? contentPagesInternalTabs
      : [];

  const headerTitle =
    activeSection === 'banners_sliders'
      ? isBn
        ? 'ব্যানার ও প্রমোশনাল স্লাইডার'
        : 'Banners & Promotional Sliders'
      : activeSection === 'website_domains'
      ? isBn
        ? 'ডোমেন ও ডিএনএস সেটিংস'
        : 'Domains & DNS Settings'
      : activeSection === 'website_content' ||
        activeSection === 'website_pages' ||
        activeSection === 'website_policies' ||
        activeSection === 'publishing_history'
      ? isBn
        ? 'কন্টেন্ট পেজ ও পলিসি এডিটর'
        : 'Content Pages & Policies'
      : isBn
      ? 'ব্র্যান্ডিং, হেডার ও লেআউট এডিটর'
      : 'Storefront Branding & Layout Editor';

  // Dynamic XML Sitemap (4.13)
  const generatedSitemapXml = useMemo(() => {
    const base = (cms.seo.canonicalBaseUrl || 'https://alvinadress.com').replace(/\/$/, '');
    const indexablePages = cms.pages.filter((p) => p.status === 'Published' && p.robots === 'index,follow');
    const publishedLandings = landings.filter((l) => (l.status === 'Published' || l.status === 'Active') && l.robotsIndex !== 'noindex,nofollow');
    const activeProds = products.filter((p) => p.status === 'Active');
    const cats = Array.from(new Set(activeProds.map((p) => p.category)));

    const urls: string[] = [
      `  <url><loc>${base}/</loc><priority>1.0</priority></url>`,
      ...cats.map((c) => `  <url><loc>${base}/category/${encodeURIComponent(c.toLowerCase().replace(/\s+/g, '-'))}</loc><priority>0.8</priority></url>`),
      ...indexablePages.map((pg) => `  <url><loc>${base}/page/${pg.slug}</loc><lastmod>${pg.updatedAt}</lastmod><priority>0.7</priority></url>`),
      ...publishedLandings.map((l) => `  <url><loc>${base}/landing/${l.slug}</loc><priority>0.8</priority></url>`),
      ...activeProds.map((p) => `  <url><loc>${base}/product/${p.slug || p.id}</loc><priority>0.9</priority></url>`),
    ];

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  }, [cms.seo.canonicalBaseUrl, cms.pages, landings, products]);

  // Dynamic Structured Data JSON-LD (4.13)
  const generatedJsonLd = useMemo(() => {
    const base = (cms.seo.canonicalBaseUrl || 'https://alvinadress.com').replace(/\/$/, '');
    const prod = products.find((p) => p.id === seoProductId) || products[0];
    return JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: cms.seo.organizationName,
            url: base,
            logo: `${base}${cms.seo.organizationLogo}`,
            contactPoint: { '@type': 'ContactPoint', telephone: cms.seo.organizationPhone, contactType: 'customer service' },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: base },
              ...(prod
                ? [
                    { '@type': 'ListItem', position: 2, name: prod.category, item: `${base}/category/${prod.category.toLowerCase()}` },
                    { '@type': 'ListItem', position: 3, name: prod.name, item: `${base}/product/${prod.slug || prod.id}` },
                  ]
                : []),
            ],
          },
          ...(prod
            ? [
                {
                  '@type': 'Product',
                  name: prod.name,
                  sku: prod.sku,
                  description: prod.description,
                  offers: {
                    '@type': 'Offer',
                    priceCurrency: 'BDT',
                    price: prod.offer > 0 && prod.offer < prod.price ? prod.offer : prod.price,
                    availability: prod.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                  },
                },
              ]
            : []),
        ],
      },
      null,
      2
    );
  }, [cms.seo, products, seoProductId]);

  // Broken Link Scanner (4.13)
  const brokenLinkReport = useMemo(() => {
    const validPageSlugs = new Set(cms.pages.map((p) => `/page/${p.slug}`));
    const validLandingSlugs = new Set(landings.map((l) => `/landing/${l.slug}`));
    const issues: { source: string; link: string; reason: string }[] = [];

    cms.menus.forEach((m) => {
      if (!m.link.trim()) {
        issues.push({ source: `Menu: ${m.label}`, link: '(empty)', reason: 'Missing target link URL' });
      } else if (m.link.startsWith('/page/') && !validPageSlugs.has(m.link)) {
        issues.push({ source: `Menu: ${m.label}`, link: m.link, reason: 'Target CMS page does not exist' });
      } else if (m.link.startsWith('/landing/') && !validLandingSlugs.has(m.link)) {
        issues.push({ source: `Menu: ${m.label}`, link: m.link, reason: 'Target Landing Page not found' });
      }
    });

    cms.banners.forEach((b) => {
      if (!b.link.trim()) {
        issues.push({ source: `Banner: ${b.title}`, link: '(empty)', reason: 'Banner CTA link is empty' });
      }
      if (!b.desktopImage || !b.mobileImage) {
        issues.push({ source: `Banner: ${b.title}`, link: 'Image asset', reason: 'Missing desktop or mobile image' });
      }
    });

    return issues;
  }, [cms.menus, cms.banners, cms.pages, landings]);

  return (
    <div className="space-y-5">
      {/* Focused Section Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              <Globe className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[var(--admin-text)]">
                {headerTitle}
              </h2>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPublicWebsiteOpen(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white border border-[var(--admin-border)] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Website</span>
          </button>
        </div>
      </div>

      {/* Internal sub-tabs strictly within the same section (never sibling sidebar menus) */}
      {scopedInternalTabs.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[var(--admin-border)] custom-scrollbar">
          {scopedInternalTabs.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-soft-bg)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isBn ? sec.labelBn : sec.labelEn}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.2 WEBSITES & DOMAINS                                                */}
      {/* ===================================================================== */}
      {activeSection === 'website_domains' && (
        <div className="space-y-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Domains</h3>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newDomainInput}
                  onChange={(e) => setNewDomainInput(e.target.value)}
                  placeholder="shop.alvinadress.com"
                  className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newDomainInput.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
                    if (!clean || !clean.includes('.')) return;
                    updateCms(
                      (prev) => ({
                        ...prev,
                        domains: [
                          ...prev.domains,
                          {
                            id: `dom-${Date.now()}`,
                            domain: clean,
                            isPrimary: false,
                            isCanonical: false,
                            status: 'Unverified',
                            httpsEnabled: false,
                            sslExpiry: 'Pending DNS',
                            verificationChecked: false,
                          },
                        ],
                      }),
                      `অতিরিক্ত ডোমেন যুক্ত হয়েছে (Unverified): ${clean}`
                    );
                    setNewDomainInput('');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  + Add Domain
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-3 px-4">Domain</th>
                    <th className="py-3 px-4">Role / Canonical</th>
                    <th className="py-3 px-4">Verification Status</th>
                    <th className="py-3 px-4">HTTPS & SSL Expiry</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {cms.domains.map((dom) => (
                    <tr key={dom.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-4 font-mono font-bold text-[var(--admin-text)]">{dom.domain}</td>
                      <td className="py-3 px-4 space-x-2">
                        {dom.isPrimary && (
                          <span className="px-2 py-0.5 rounded bg-[#2563EB]/20 text-[var(--admin-soft-text)] font-bold">Primary</span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            updateCms(
                              (prev) => ({
                                ...prev,
                                domains: prev.domains.map((d) => ({ ...d, isCanonical: d.id === dom.id })),
                              }),
                              `Canonical Domain set to ${dom.domain}`
                            )
                          }
                          className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                            dom.isCanonical
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                              : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {dom.isCanonical ? 'Canonical ✓' : 'Set Canonical'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            dom.verificationChecked && dom.status === 'Active'
                              ? 'bg-emerald-950/70 text-emerald-300'
                              : 'bg-amber-950/70 text-amber-300'
                          }`}
                        >
                          {dom.verificationChecked ? `Verified (${dom.status})` : `Not Verified (${dom.status})`}
                        </span>
                        {dom.lastCheckedAt && (
                          <div className="text-[10px] text-[var(--admin-text-muted)] font-mono mt-0.5">Checked: {dom.lastCheckedAt}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <div>{dom.httpsEnabled ? 'HTTPS Enabled' : 'HTTPS Off'}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">SSL Expiry: {dom.sslExpiry}</div>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const validSyntax = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(dom.domain);
                            const isLocalHost = window.location.hostname === dom.domain;
                            updateCms(
                              (prev) => ({
                                ...prev,
                                domains: prev.domains.map((d) =>
                                  d.id === dom.id
                                    ? {
                                        ...d,
                                        verificationChecked: true,
                                        status: validSyntax && isLocalHost ? 'Active' : 'Pending DNS',
                                        lastCheckedAt: new Date().toLocaleTimeString(),
                                      }
                                    : d
                                ),
                              }),
                              validSyntax && isLocalHost
                                ? `DNS Verified: ${dom.domain}`
                                : `DNS Check Completed for ${dom.domain}: CNAME/A Record pointing pending.`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-bold cursor-pointer"
                        >
                          Check DNS
                        </button>
                        {!dom.isPrimary && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCms(
                                (prev) => ({
                                  ...prev,
                                  domains: prev.domains.map((d) => ({ ...d, isPrimary: d.id === dom.id })),
                                }),
                                `Primary domain changed to ${dom.domain}`
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text)] font-bold cursor-pointer"
                          >
                            Make Primary
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Domain Redirect Rules */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">URL Redirect Rules (301 / 302)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={redirectFrom}
                onChange={(e) => setRedirectFrom(e.target.value)}
                placeholder="/old-path"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
              <input
                type="text"
                value={redirectTo}
                onChange={(e) => setRedirectTo(e.target.value)}
                placeholder="/new-destination"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
              <select
                value={redirectCode}
                onChange={(e) => setRedirectCode(Number(e.target.value) as 301 | 302)}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value={301}>301 Permanent</option>
                <option value={302}>302 Temporary</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!redirectFrom.trim() || !redirectTo.trim()) return;
                  updateCms(
                    (prev) => ({
                      ...prev,
                      redirects: [
                        ...prev.redirects,
                        { id: `red-${Date.now()}`, fromPath: redirectFrom.trim(), toPath: redirectTo.trim(), code: redirectCode },
                      ],
                    }),
                    'Redirect rule added!'
                  );
                  setRedirectFrom('');
                  setRedirectTo('');
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
              >
                + Add Redirect
              </button>
            </div>
            <div className="space-y-1.5">
              {cms.redirects.map((r) => (
                <div key={r.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between font-mono">
                  <span>
                    <strong className="text-[#60A5FA]">{r.code}</strong> · {r.fromPath} → {r.toPath}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCms((prev) => ({
                        ...prev,
                        redirects: prev.redirects.filter((it) => it.id !== r.id),
                      }))
                    }
                    className="text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.3 HOMEPAGE BUILDER (Edit, Add, Remove, Duplicate, Reorder, Publish)*/}
      {/* ===================================================================== */}
      {activeSection === 'homepage_management' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Homepage Builder ({cms.homepageDraftSections.length} Sections)</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!canRestoreVersion) {
                    showCmsToast(`Permission denied: ${userRole} cannot restore previous homepage versions.`, true);
                    return;
                  }
                  const lastSnap = cms.history.find((h) => h.snapshot.homepagePublishedSections);
                  if (!lastSnap?.snapshot.homepagePublishedSections) return;
                  updateCms(
                    (prev) => ({
                      ...prev,
                      homepageDraftSections: lastSnap.snapshot.homepagePublishedSections!,
                    }),
                    `Restored Homepage Sections from ${lastSnap.version}`
                  );
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Previous</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPublicWebsiteOpen(true)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canEditHomepage) {
                    showCmsToast(`Permission denied: ${userRole} cannot edit homepage.`, true);
                    return;
                  }
                  updateCms(
                    (prev) => ({ ...prev, homepageStatus: 'Draft' }),
                    'Homepage Draft Saved!'
                  );
                }}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canPublishWebsite) {
                    showCmsToast(`Permission denied: ${userRole} cannot publish homepage to live website.`, true);
                    return;
                  }
                  updateCms(
                    (prev) => ({
                      ...prev,
                      homepageStatus: 'Published',
                      homepagePublishedSections: prev.homepageDraftSections,
                      lastPublishedAt: new Date().toLocaleString('en-GB', { hour12: true }),
                      history: pushHistory(
                        prev,
                        'Homepage Builder',
                        'Draft homepage layout',
                        `Published ${prev.homepageDraftSections.filter((s) => s.isEnabled).length} active sections`
                      ),
                    }),
                    'Homepage Published to Public ALVINA Storefront!'
                  );
                  recordStructuredVersion({
                    entityType: 'homepage',
                    entityId: 'homepage',
                    entityName: 'ALVINA Storefront Homepage',
                    slug: 'home',
                    status: 'Published',
                    editorName: userRole,
                    editorRole: userRole,
                    summary: `Published ${cms.homepageDraftSections.filter((s) => s.isEnabled).length} active sections`,
                    snapshot: { homepagePublishedSections: cms.homepageDraftSections },
                  });
                  if (onSaveHomepageSections) {
                    onSaveHomepageSections(cms.homepageDraftSections);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Publish Homepage</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Sections List */}
            <div className="lg:col-span-7 p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
                <span className="font-bold text-[var(--admin-text)]">Homepage Sections (Drag to Reorder)</span>
                <button
                  type="button"
                  onClick={() => {
                    const newSec: HomepageSectionConfig = {
                      id: `sec-${Date.now()}`,
                      title: 'Custom Collection Showcase',
                      banglaTitle: 'নতুন স্পেশাল কালেকশন',
                      type: 'special_offers',
                      isEnabled: true,
                      order: cms.homepageDraftSections.length + 1,
                      promotionalText: 'Limited Festive Stock Available',
                    };
                    updateCms((prev) => ({
                      ...prev,
                      homepageDraftSections: [...prev.homepageDraftSections, newSec],
                    }));
                    setEditingHomeSectionId(newSec.id);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  + Add Section
                </button>
              </div>

              <div className="space-y-2 max-h-[520px] overflow-y-auto custom-scrollbar pr-1">
                {cms.homepageDraftSections.map((sec, idx) => {
                  const selected = editingHomeSectionId === sec.id;
                  return (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => setDragSecIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragSecIdx !== null && dragSecIdx !== idx) {
                          const list = [...cms.homepageDraftSections];
                          const [moved] = list.splice(dragSecIdx, 1);
                          list.splice(idx, 0, moved);
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: list.map((s, i) => ({ ...s, order: i + 1 })),
                          }));
                        }
                        setDragSecIdx(null);
                      }}
                      onClick={() => setEditingHomeSectionId(sec.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                        selected
                          ? 'bg-[var(--admin-surface)] border-[#2563EB]'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[var(--admin-border)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--admin-text)] truncate">
                          {idx + 1}. {sec.title}
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                          {sec.banglaTitle} · {sec.isEnabled ? 'Visible' : 'Hidden'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === 0) return;
                            const list = [...cms.homepageDraftSections];
                            [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                            updateCms((prev) => ({
                              ...prev,
                              homepageDraftSections: list.map((s, i) => ({ ...s, order: i + 1 })),
                            }));
                          }}
                          className="p-1.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                          title="Move Up"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === cms.homepageDraftSections.length - 1) return;
                            const list = [...cms.homepageDraftSections];
                            [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                            updateCms((prev) => ({
                              ...prev,
                              homepageDraftSections: list.map((s, i) => ({ ...s, order: i + 1 })),
                            }));
                          }}
                          className="p-1.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                          title="Move Down"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCms((prev) => ({
                              ...prev,
                              homepageDraftSections: prev.homepageDraftSections.map((s) =>
                                s.id === sec.id ? { ...s, isEnabled: !s.isEnabled } : s
                              ),
                            }))
                          }
                          className={`p-1.5 rounded cursor-pointer ${
                            sec.isEnabled ? 'bg-emerald-950/70 text-emerald-300' : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                          }`}
                          title="Hide / Show Section"
                        >
                          {sec.isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const copy: HomepageSectionConfig = {
                              ...sec,
                              id: `sec-${Date.now()}`,
                              title: `${sec.title} (Copy)`,
                            };
                            updateCms((prev) => ({
                              ...prev,
                              homepageDraftSections: [...prev.homepageDraftSections, copy],
                            }));
                          }}
                          className="p-1.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] cursor-pointer"
                          title="Duplicate Section"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCms((prev) => ({
                              ...prev,
                              homepageDraftSections: prev.homepageDraftSections.filter((s) => s.id !== sec.id),
                            }))
                          }
                          className="p-1.5 rounded bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                          title="Remove Section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section Property Editor */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3.5">
              <h4 className="text-sm font-bold text-[#60A5FA]">Edit Selected Section</h4>
              {editingHomeSection ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Section Type</label>
                    <select
                      value={editingHomeSection.type}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homepageDraftSections: prev.homepageDraftSections.map((s) =>
                            s.id === editingHomeSection.id ? { ...s, type: e.target.value as any } : s
                          ),
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    >
                      <option value="announcement_bar">Announcement Bar</option>
                      <option value="hero_slider">Hero Section</option>
                      <option value="banner">Custom Editorial Banner</option>
                      <option value="category_grid">Category Grid Showcase</option>
                      <option value="shop_by_category">Featured Categories</option>
                      <option value="product_collection">Product Collection Grid</option>
                      <option value="product_carousel">Product Carousel Strip</option>
                      <option value="service_collection">Beauty Parlour Services Showcase</option>
                      <option value="new_arrivals">New Arrivals</option>
                      <option value="best_sellers">Best Sellers</option>
                      <option value="trending_products">Featured / Trending Products</option>
                      <option value="womens_collection">Women’s Collection</option>
                      <option value="girls_collection">Girls’ Collection</option>
                      <option value="jewellery_collection">Jewellery Collection</option>
                      <option value="beauty_skincare">Beauty & Skincare</option>
                      <option value="promo_section">Campaign & Offers Promo Strip</option>
                      <option value="special_offers">Promotional Banners & Offers</option>
                      <option value="image_text">Image + Editorial Text Split</option>
                      <option value="info_about">Brand Info / Story Block</option>
                      <option value="featured_brands">Brand Story / Brands</option>
                      <option value="customer_reviews">Customer Reviews</option>
                      <option value="custom_content">Custom HTML / Editorial Block</option>
                      <option value="newsletter">Newsletter</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">English Title</label>
                    <input
                      type="text"
                      value={editingHomeSection.title}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homepageDraftSections: prev.homepageDraftSections.map((s) =>
                            s.id === editingHomeSection.id ? { ...s, title: e.target.value } : s
                          ),
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Bangla Heading</label>
                    <input
                      type="text"
                      value={editingHomeSection.banglaTitle}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homepageDraftSections: prev.homepageDraftSections.map((s) =>
                            s.id === editingHomeSection.id ? { ...s, banglaTitle: e.target.value } : s
                          ),
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Promotional Subtitle</label>
                    <input
                      type="text"
                      value={editingHomeSection.promotionalText || ''}
                      onChange={(e) =>
                        updateCms((prev) => ({
                          ...prev,
                          homepageDraftSections: prev.homepageDraftSections.map((s) =>
                            s.id === editingHomeSection.id ? { ...s, promotionalText: e.target.value } : s
                          ),
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">CTA Label</label>
                      <input
                        type="text"
                        value={editingHomeSection.ctaLabel || ''}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, ctaLabel: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="Explore Collection"
                        className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">CTA Link</label>
                      <input
                        type="text"
                        value={editingHomeSection.ctaLink || ''}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, ctaLink: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="/dress"
                        className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">Status</label>
                      <select
                        value={editingHomeSection.publishStatus || editingHomeSection.status || 'Published'}
                        onChange={(e) => {
                          const val = e.target.value as 'Published' | 'Draft' | 'Scheduled' | 'Hidden';
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, publishStatus: val, status: val } : s
                            ),
                          }));
                        }}
                        className="w-full px-2 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      >
                        <option value="Published">Published</option>
                        <option value="Draft">Draft</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Hidden">Hidden</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">Start Date</label>
                      <input
                        type="date"
                        value={editingHomeSection.scheduleStart || editingHomeSection.scheduledStart || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, scheduleStart: val, scheduledStart: val } : s
                            ),
                          }));
                        }}
                        className="w-full px-2 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">End Date</label>
                      <input
                        type="date"
                        value={editingHomeSection.scheduleEnd || editingHomeSection.scheduledEnd || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, scheduleEnd: val, scheduledEnd: val } : s
                            ),
                          }));
                        }}
                        className="w-full px-2 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  </div>

                  {(editingHomeSection.type === 'custom_content' || editingHomeSection.type === 'image_text' || editingHomeSection.type === 'info_about') && (
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">Custom Body / HTML Content</label>
                      <textarea
                        rows={3}
                        value={editingHomeSection.content || editingHomeSection.customHtml || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, content: val, customHtml: val } : s
                            ),
                          }));
                        }}
                        placeholder="Editorial copy or safe formatted text block..."
                        className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[var(--admin-text)] mb-1 font-semibold">Section Banner Image</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editingHomeSection.bannerImage || ''}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            homepageDraftSections: prev.homepageDraftSections.map((s) =>
                              s.id === editingHomeSection.id ? { ...s, bannerImage: e.target.value } : s
                            ),
                          }))
                        }
                        className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMediaTarget({
                            folder: 'Banners',
                            onPicked: (url) =>
                              updateCms((prev) => ({
                                ...prev,
                                homepageDraftSections: prev.homepageDraftSections.map((s) =>
                                  s.id === editingHomeSection.id ? { ...s, bannerImage: url } : s
                                ),
                              })),
                          })
                        }
                        className="px-3 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                      >
                        {isBn ? 'গ্যালারি থেকে বাছাই' : 'Choose from Gallery'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-[var(--admin-text-muted)]">বাম দিক থেকে যেকোনো সেকশন সিলেক্ট করুন।</div>
              )}
            </div>
          </div>

          {/* Editable Storefront Benefits & Division Info Blocks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[var(--admin-text)]">Editable Storefront Benefits Bar</h4>
                <button
                  type="button"
                  onClick={() => updateCms((p) => p, 'Benefits strip saved!')}
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Save Benefits
                </button>
              </div>
              <div className="space-y-2.5">
                {(cms.benefits || getDefaultWebsiteCmsState().benefits || []).map((ben, bIdx) => (
                  <div key={ben.id} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={ben.title}
                      onChange={(e) => {
                        const list = [...(cms.benefits || getDefaultWebsiteCmsState().benefits || [])];
                        list[bIdx] = { ...ben, title: e.target.value };
                        updateCms((p) => ({ ...p, benefits: list }));
                      }}
                      placeholder="Benefit Title"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold"
                    />
                    <input
                      type="text"
                      value={ben.subtitle}
                      onChange={(e) => {
                        const list = [...(cms.benefits || getDefaultWebsiteCmsState().benefits || [])];
                        list[bIdx] = { ...ben, subtitle: e.target.value };
                        updateCms((p) => ({ ...p, benefits: list }));
                      }}
                      placeholder="Benefit Subtitle"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    />
                    <select
                      value={ben.icon}
                      onChange={(e) => {
                        const list = [...(cms.benefits || getDefaultWebsiteCmsState().benefits || [])];
                        list[bIdx] = { ...ben, icon: e.target.value as any };
                        updateCms((p) => ({ ...p, benefits: list }));
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="truck">Truck (Delivery)</option>
                      <option value="shield">Shield (Authentic)</option>
                      <option value="rotate">Rotate (Exchange)</option>
                      <option value="sparkles">Sparkles (Artistry)</option>
                      <option value="check">Checkmark</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[var(--admin-text)]">Department Information Blocks</h4>
                <button
                  type="button"
                  onClick={() => updateCms((p) => p, 'Info Blocks saved!')}
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Save Info Blocks
                </button>
              </div>
              {(['dress', 'skincare', 'beauty'] as const).map((deptKey) => {
                const block = (cms.infoBlocks || getDefaultWebsiteCmsState().infoBlocks!)[deptKey];
                return (
                  <div key={deptKey} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">{deptKey} Section Info</span>
                    <input
                      type="text"
                      value={block.title}
                      onChange={(e) => {
                        const cur = cms.infoBlocks || getDefaultWebsiteCmsState().infoBlocks!;
                        updateCms((p) => ({
                          ...p,
                          infoBlocks: { ...cur, [deptKey]: { ...cur[deptKey], title: e.target.value } },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={block.body}
                      onChange={(e) => {
                        const cur = cms.infoBlocks || getDefaultWebsiteCmsState().infoBlocks!;
                        updateCms((p) => ({
                          ...p,
                          infoBlocks: { ...cur, [deptKey]: { ...cur[deptKey], body: e.target.value } },
                        }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.4 HEADER MANAGEMENT                                                 */}
      {/* ===================================================================== */}
      {activeSection === 'website_header' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Header & Announcement Bar Configuration</h3>
            <button
              type="button"
              onClick={() =>
                updateCms((prev) => prev, 'Header settings saved & synced to Public Storefront!')
              }
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
            >
              Save Header
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Brand Title</label>
              <input
                type="text"
                value={cms.header.brandTitle}
                onChange={(e) =>
                  updateCms((p) => ({ ...p, header: { ...p.header, brandTitle: e.target.value } }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Header Logo URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cms.header.logoUrl}
                  onChange={(e) =>
                    updateCms((p) => ({ ...p, header: { ...p.header, logoUrl: e.target.value } }))
                  }
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Logos',
                      onPicked: (url) =>
                        updateCms((p) => ({ ...p, header: { ...p.header, logoUrl: url } })),
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                >
                  {isBn ? 'গ্যালারি থেকে বাছাই' : 'Choose from Gallery'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Announcement Bar Text</label>
              <input
                type="text"
                value={cms.header.announcementText}
                onChange={(e) =>
                  updateCms((p) => ({ ...p, header: { ...p.header, announcementText: e.target.value } }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Contact Phone</label>
                <input
                  type="text"
                  value={cms.header.phone}
                  onChange={(e) =>
                    updateCms((p) => ({ ...p, header: { ...p.header, phone: e.target.value } }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Contact Email</label>
                <input
                  type="text"
                  value={cms.header.email}
                  onChange={(e) =>
                    updateCms((p) => ({ ...p, header: { ...p.header, email: e.target.value } }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { key: 'announcementEnabled', label: 'Announcement Bar' },
              { key: 'stickyHeader', label: 'Sticky Header' },
              { key: 'showSearch', label: 'Search Bar' },
              { key: 'showCartIcon', label: 'Cart Icon' },
              { key: 'showAccountIcon', label: 'Customer Account' },
              { key: 'showDressButton', label: 'Dress Button' },
              { key: 'showSkincareButton', label: 'Skincare Button' },
              { key: 'showWhatsAppIcon', label: 'WhatsApp Icon' },
              { key: 'showMobileHeader', label: 'Mobile Header' },
            ].map((item) => (
              <label
                key={item.key}
                className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer"
              >
                <span className="text-[var(--admin-text)] font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={
                    item.key === 'showDressButton' || item.key === 'showSkincareButton'
                      ? (cms.header as any)[item.key] !== false
                      : Boolean((cms.header as any)[item.key])
                  }
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      header: { ...p.header, [item.key]: e.target.checked },
                    }))
                  }
                  className="accent-[#2563EB]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Header Background</label>
              <input
                type="color"
                value={cms.header.bgColor}
                onChange={(e) => updateCms((p) => ({ ...p, header: { ...p.header, bgColor: e.target.value } }))}
                className="w-full h-10 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-1"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Header Text Color</label>
              <input
                type="color"
                value={cms.header.textColor}
                onChange={(e) => updateCms((p) => ({ ...p, header: { ...p.header, textColor: e.target.value } }))}
                className="w-full h-10 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-1"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Accent Color</label>
              <input
                type="color"
                value={cms.header.accentColor}
                onChange={(e) => updateCms((p) => ({ ...p, header: { ...p.header, accentColor: e.target.value } }))}
                className="w-full h-10 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-1"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Mobile Menu Style</label>
              <select
                value={cms.header.mobileMenuStyle}
                onChange={(e) =>
                  updateCms((p) => ({ ...p, header: { ...p.header, mobileMenuStyle: e.target.value as any } }))
                }
                className="w-full px-3 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="Drawer">Slide-in Drawer</option>
                <option value="Full Screen">Full Screen Overlay</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.5 NAVIGATION MENUS                                                  */}
      {/* ===================================================================== */}
      {activeSection === 'website_navigation' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Main Menu', 'Footer Menu', 'Mobile Menu', 'Category Menu'] as const).map((mt) => (
                <button
                  key={mt}
                  type="button"
                  onClick={() => setActiveMenuType(mt)}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                    activeMenuType === mt ? 'bg-[#2563EB] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {mt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPublicWebsiteOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] font-bold cursor-pointer"
              >
                Preview Menu
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canPublishWebsite) {
                    showCmsToast(`Permission denied: ${userRole} cannot publish menus.`, true);
                    return;
                  }
                  updateCms(
                    (prev) => ({
                      ...prev,
                      history: pushHistory(prev, 'Navigation Menus', 'Menu draft', `Published ${activeMenuType}`),
                    }),
                    `${activeMenuType} Published!`
                  );
                }}
                className="px-4 py-1.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
              >
                Publish Menus
              </button>
            </div>
          </div>

          {/* Add Menu Item Row */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-6 gap-2">
            <input
              type="text"
              value={newMenuForm.label}
              onChange={(e) => setNewMenuForm((p) => ({ ...p, label: e.target.value }))}
              placeholder="Menu Label (e.g. Sharee)"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <select
              value={newMenuForm.linkType}
              onChange={(e) => setNewMenuForm((p) => ({ ...p, linkType: e.target.value as any }))}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            >
              <option value="internal">Internal Link</option>
              <option value="external">External Link</option>
            </select>
            <input
              type="text"
              value={newMenuForm.link}
              onChange={(e) => setNewMenuForm((p) => ({ ...p, link: e.target.value }))}
              placeholder={newMenuForm.linkType === 'internal' ? '/category/sharee' : 'https://...'}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
            />
            <select
              value={newMenuForm.style}
              onChange={(e) => setNewMenuForm((p) => ({ ...p, style: e.target.value as any }))}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            >
              <option value="Link">Standard Link</option>
              <option value="Dropdown">Dropdown Menu</option>
              <option value="Mega Menu">Mega Menu</option>
            </select>
            <select
              value={newMenuForm.parentId}
              onChange={(e) => setNewMenuForm((p) => ({ ...p, parentId: e.target.value }))}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            >
              <option value="">Top-Level Item</option>
              {cms.menus
                .filter((m) => m.menuType === activeMenuType && !m.parentId)
                .map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    Nest under: {parent.label}
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={() => {
                if (!canManageNav) {
                  showCmsToast(`Permission denied: ${userRole} cannot modify navigation menus.`, true);
                  return;
                }
                if (!newMenuForm.label.trim() || !newMenuForm.link.trim()) return;
                const item: WebsiteMenuItem = {
                  id: `m-${Date.now()}`,
                  label: sanitizeHtml(newMenuForm.label.trim(), false),
                  link: sanitizeUrl(newMenuForm.link.trim()),
                  linkType: newMenuForm.linkType,
                  menuType: activeMenuType,
                  style: newMenuForm.style,
                  parentId: newMenuForm.parentId || null,
                  sortOrder: cms.menus.length + 1,
                };
                updateCms((prev) => ({ ...prev, menus: [...prev.menus, item] }), 'Menu item added!');
                setNewMenuForm({ label: '', link: '/category/three-piece', linkType: 'internal', style: 'Link', parentId: '' });
              }}
              className="px-3 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
            >
              + Add Menu Item
            </button>
          </div>

          <div className="space-y-2">
            {cms.menus
              .filter((m) => m.menuType === activeMenuType)
              .map((item, idx) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-2 ${
                    item.parentId ? 'ml-6 border-dashed' : ''
                  }`}
                >
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">
                      {item.parentId ? '↳ ' : ''}
                      {item.label} <span className="text-[#60A5FA] font-normal">· {item.style}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                      {item.linkType.toUpperCase()} · {item.link}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = cms.menus.filter((m) => m.menuType === activeMenuType);
                        if (idx === 0) return;
                        const prevItem = filtered[idx - 1];
                        updateCms((prev) => ({
                          ...prev,
                          menus: prev.menus.map((m) =>
                            m.id === item.id
                              ? { ...m, sortOrder: prevItem.sortOrder }
                              : m.id === prevItem.id
                              ? { ...m, sortOrder: item.sortOrder }
                              : m
                          ).sort((a, b) => a.sortOrder - b.sortOrder),
                        }));
                      }}
                      className="p-1.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCms((prev) => ({ ...prev, menus: prev.menus.filter((m) => m.id !== item.id) }))
                      }
                      className="p-1.5 rounded bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.6 BANNERS & PROMOTIONS                                              */}
      {/* ===================================================================== */}
      {activeSection === 'banners_sliders' && (() => {
        const heroCfg = cms.heroSettings || getDefaultWebsiteCmsState().heroSettings!;
        const popupCfg = cms.popupConfig || getDefaultWebsiteCmsState().popupConfig!;
        return (
        <div className="space-y-5 text-xs">
          {/* Main Storefront Hero Configuration */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Main Storefront Hero Banner & Overlay Controls</h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">Controls desktop/mobile images, focal point, height presets, overlay pills & schedule on the live homepage.</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={heroCfg.enabled}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        heroSettings: { ...(p.heroSettings || heroCfg), enabled: e.target.checked },
                      }))
                    }
                    className="accent-[#2563EB]"
                  />
                  Hero Enabled
                </label>
                <button
                  type="button"
                  onClick={() => updateCms((p) => p, 'Hero Settings Saved & Synced!')}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Save Hero Settings
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block mb-1 font-semibold">Headline</label>
                <input
                  type="text"
                  value={heroCfg.headline}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      heroSettings: { ...(p.heroSettings || heroCfg), headline: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold">Primary CTA Label</label>
                <input
                  type="text"
                  value={heroCfg.ctaLabel}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      heroSettings: { ...(p.heroSettings || heroCfg), ctaLabel: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold">CTA Target Link</label>
                <input
                  type="text"
                  value={heroCfg.ctaLink}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      heroSettings: { ...(p.heroSettings || heroCfg), ctaLink: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block mb-1 font-semibold">Description Subtitle</label>
                <input
                  type="text"
                  value={heroCfg.description}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      heroSettings: { ...(p.heroSettings || heroCfg), description: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold">Desktop Hero Image</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={heroCfg.desktopImage}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        heroSettings: { ...(p.heroSettings || heroCfg), desktopImage: e.target.value },
                      }))
                    }
                    className="flex-1 px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMediaTarget({
                        folder: 'Banners',
                        onPicked: (url) =>
                          updateCms((p) => ({
                            ...p,
                            heroSettings: { ...(p.heroSettings || heroCfg), desktopImage: url },
                          })),
                      })
                    }
                    className="px-2.5 py-2 rounded-xl bg-[#A085AB] text-white keep-white font-bold cursor-pointer"
                  >
                    Gallery
                  </button>
                </div>
              </div>
              <div>
                <label className="block mb-1 font-semibold">Mobile Hero Image</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={heroCfg.mobileImage}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        heroSettings: { ...(p.heroSettings || heroCfg), mobileImage: e.target.value },
                      }))
                    }
                    className="flex-1 px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMediaTarget({
                        folder: 'Banners',
                        onPicked: (url) =>
                          updateCms((p) => ({
                            ...p,
                            heroSettings: { ...(p.heroSettings || heroCfg), mobileImage: url },
                          })),
                      })
                    }
                    className="px-2.5 py-2 rounded-xl bg-[#A085AB] text-white keep-white font-bold cursor-pointer"
                  >
                    Gallery
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block mb-1 font-semibold">Desktop Height</label>
                  <select
                    value={heroCfg.desktopHeightPx}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        heroSettings: { ...(p.heroSettings || heroCfg), desktopHeightPx: Number(e.target.value) },
                      }))
                    }
                    className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                  >
                    <option value={440}>Compact (440px)</option>
                    <option value={540}>Balanced (540px)</option>
                    <option value={640}>Tall Editorial (640px)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold">Mobile Height</label>
                  <select
                    value={heroCfg.mobileHeightPx}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        heroSettings: { ...(p.heroSettings || heroCfg), mobileHeightPx: Number(e.target.value) },
                      }))
                    }
                    className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                  >
                    <option value={340}>Compact (340px)</option>
                    <option value={420}>Standard (420px)</option>
                    <option value={500}>Tall (500px)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block mb-1 font-semibold">Focal Point</label>
                <select
                  value={heroCfg.focalPoint}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      heroSettings: { ...(p.heroSettings || heroCfg), focalPoint: e.target.value as any },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                >
                  <option value="center">Center</option>
                  <option value="top">Top (Portrait Focus)</option>
                  <option value="bottom">Bottom (Hem Focus)</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold">Text Alignment</label>
                <select
                  value={heroCfg.textAlign}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      heroSettings: { ...(p.heroSettings || heroCfg), textAlign: e.target.value as any },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="w-full p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                  <span className="font-semibold">Show Hero Bottom Overlay Links</span>
                  <input
                    type="checkbox"
                    checked={heroCfg.showOverlayLinks}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        heroSettings: { ...(p.heroSettings || heroCfg), showOverlayLinks: e.target.checked },
                      }))
                    }
                    className="accent-[#2563EB]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Promotional Popup Modal Manager */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Storefront Promotional Popup Modal</h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">Configure scheduled welcome/campaign popup modal with frequency & device controls.</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={popupCfg.enabled}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        popupConfig: { ...(p.popupConfig || popupCfg), enabled: e.target.checked },
                      }))
                    }
                    className="accent-[#2563EB]"
                  />
                  Popup Enabled
                </label>
                <button
                  type="button"
                  onClick={() => updateCms((p) => p, 'Promotional Popup Saved!')}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Save Popup Settings
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                value={popupCfg.title}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), title: e.target.value },
                  }))
                }
                placeholder="Popup Title"
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
              />
              <input
                type="text"
                value={popupCfg.subtitle}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), subtitle: e.target.value },
                  }))
                }
                placeholder="Subtitle"
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
              />
              <input
                type="text"
                value={popupCfg.offerText}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), offerText: e.target.value },
                  }))
                }
                placeholder="Offer Details"
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={popupCfg.imageUrl}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      popupConfig: { ...(p.popupConfig || popupCfg), imageUrl: e.target.value },
                    }))
                  }
                  placeholder="Popup Image URL"
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Banners',
                      onPicked: (url) =>
                        updateCms((p) => ({
                          ...p,
                          popupConfig: { ...(p.popupConfig || popupCfg), imageUrl: url },
                        })),
                    })
                  }
                  className="px-2.5 py-2 rounded-xl bg-[#A085AB] text-white keep-white font-bold cursor-pointer"
                >
                  Gallery
                </button>
              </div>
              <input
                type="text"
                value={popupCfg.ctaLabel}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), ctaLabel: e.target.value },
                  }))
                }
                placeholder="CTA Button Label"
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
              />
              <input
                type="text"
                value={popupCfg.ctaLink}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), ctaLink: e.target.value },
                  }))
                }
                placeholder="CTA Target (/dress, /skincare)"
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono"
              />
              <select
                value={popupCfg.frequency}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), frequency: e.target.value as any },
                  }))
                }
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
              >
                <option value="once_session">Once per Session</option>
                <option value="once_day">Once per Day</option>
                <option value="cooldown_hours">Custom Cooldown (Hours)</option>
              </select>
              <select
                value={popupCfg.deviceTarget}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    popupConfig: { ...(p.popupConfig || popupCfg), deviceTarget: e.target.value as any },
                  }))
                }
                className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
              >
                <option value="all">All Devices</option>
                <option value="desktop">Desktop Only</option>
                <option value="mobile">Mobile Only</option>
              </select>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={popupCfg.startDate || ''}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      popupConfig: { ...(p.popupConfig || popupCfg), startDate: e.target.value },
                    }))
                  }
                  className="px-2 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                />
                <input
                  type="date"
                  value={popupCfg.endDate || ''}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      popupConfig: { ...(p.popupConfig || popupCfg), endDate: e.target.value },
                    }))
                  }
                  className="px-2 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Add/Edit Banner Card */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {editingBannerId ? 'Edit Banner / Promotion' : '+ Add New Website Banner'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={bannerForm.title}
                onChange={(e) => setBannerForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Banner Title *"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Banner Subtitle"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={bannerForm.buttonText}
                onChange={(e) => setBannerForm((p) => ({ ...p, buttonText: e.target.value }))}
                placeholder="Button Text"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={bannerForm.link}
                onChange={(e) => setBannerForm((p) => ({ ...p, link: e.target.value }))}
                placeholder="Target Link (/category/anarkali)"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
              <select
                value={bannerForm.position}
                onChange={(e) => setBannerForm((p) => ({ ...p, position: e.target.value as any }))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="Hero Main">Hero Main</option>
                <option value="Top Promo Strip">Top Promo Strip</option>
                <option value="Mid Collection">Mid Collection</option>
                <option value="Category Header">Category Header</option>
              </select>
              <select
                value={bannerForm.status}
                onChange={(e) => setBannerForm((p) => ({ ...p, status: e.target.value as any }))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Disabled">Disabled</option>
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={bannerForm.desktopImage}
                  onChange={(e) => setBannerForm((p) => ({ ...p, desktopImage: e.target.value }))}
                  placeholder="Desktop Image URL"
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Banners',
                      onPicked: (url) => setBannerForm((p) => ({ ...p, desktopImage: url })),
                    })
                  }
                  className="px-2.5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                >
                  {isBn ? 'গ্যালারি (ডেস্কটপ)' : 'Gallery (Desktop)'}
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={bannerForm.mobileImage}
                  onChange={(e) => setBannerForm((p) => ({ ...p, mobileImage: e.target.value }))}
                  placeholder="Mobile Image URL"
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Banners',
                      onPicked: (url) => setBannerForm((p) => ({ ...p, mobileImage: url })),
                    })
                  }
                  className="px-2.5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                >
                  {isBn ? 'গ্যালারি (মোবাইল)' : 'Gallery (Mobile)'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={bannerForm.startDate}
                  onChange={(e) => setBannerForm((p) => ({ ...p, startDate: e.target.value }))}
                  className="px-2 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                />
                <input
                  type="date"
                  value={bannerForm.endDate}
                  onChange={(e) => setBannerForm((p) => ({ ...p, endDate: e.target.value }))}
                  className="px-2 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              {editingBannerId && (
                <button
                  type="button"
                  onClick={() => setEditingBannerId(null)}
                  className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!canEditHomepage) {
                    showCmsToast(`Permission denied: ${userRole} cannot modify banners.`, true);
                    return;
                  }
                  if (bannerForm.status === 'Published' && !canPublishWebsite) {
                    showCmsToast(`Permission denied: ${userRole} cannot publish banners directly.`, true);
                    return;
                  }
                  if (!bannerForm.title.trim()) return;
                  const safeBanner = {
                    ...bannerForm,
                    title: sanitizeHtml(bannerForm.title.trim(), false),
                    subtitle: sanitizeHtml(bannerForm.subtitle.trim(), false),
                    buttonText: sanitizeHtml(bannerForm.buttonText.trim(), false),
                    link: sanitizeUrl(bannerForm.link),
                  };
                  if (editingBannerId) {
                    updateCms(
                      (prev) => ({
                        ...prev,
                        banners: prev.banners.map((b) => (b.id === editingBannerId ? { ...b, ...safeBanner } : b)),
                      }),
                      'Banner updated!'
                    );
                    setEditingBannerId(null);
                  } else {
                    const nb: WebsiteBanner = { id: `ban-${Date.now()}`, ...safeBanner };
                    updateCms((prev) => ({ ...prev, banners: [...prev.banners, nb] }), 'Banner added!');
                  }
                  setBannerForm({
                    title: '',
                    subtitle: '',
                    buttonText: 'Shop Now',
                    link: '/category/three-piece',
                    desktopImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
                    mobileImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
                    startDate: '2026-11-13',
                    endDate: '2026-12-31',
                    position: 'Hero Main',
                    sortOrder: cms.banners.length + 1,
                    status: 'Draft',
                  });
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
              >
                {editingBannerId ? 'Save Banner' : 'Add Banner'}
              </button>
            </div>
          </div>

          {/* Banners List */}
          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-4">Desktop / Mobile</th>
                  <th className="py-3 px-4">Title & Link</th>
                  <th className="py-3 px-4">Position & Schedule</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {cms.banners.map((b) => (
                  <tr key={b.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <img src={b.desktopImage} alt="" className="w-16 h-10 rounded object-cover border border-[var(--admin-border)]" />
                        <img src={b.mobileImage} alt="" className="w-8 h-10 rounded object-cover border border-[var(--admin-border)]" />
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-[var(--admin-text)]">{b.title}</div>
                      <div className="font-mono text-[11px] text-[#60A5FA]">{b.link}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[var(--admin-text)]">{b.position} · Order #{b.sortOrder}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                        {b.startDate} → {b.endDate}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-bold">{b.status}</span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setPreviewBanner(b)}
                        className="p-1.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                        title="Preview Banner"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBannerId(b.id);
                          setBannerForm({
                            title: b.title,
                            subtitle: b.subtitle,
                            buttonText: b.buttonText,
                            link: b.link,
                            desktopImage: b.desktopImage,
                            mobileImage: b.mobileImage,
                            startDate: b.startDate,
                            endDate: b.endDate,
                            position: b.position,
                            sortOrder: b.sortOrder,
                            status: b.status,
                          });
                        }}
                        className="p-1.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCms(
                            (prev) => ({
                              ...prev,
                              banners: prev.banners.map((x) =>
                                x.id === b.id
                                  ? { ...x, status: x.status === 'Published' ? 'Disabled' : 'Published' }
                                  : x
                              ),
                            }),
                            b.status === 'Published' ? 'Banner Disabled' : 'Banner Published!'
                          )
                        }
                        className="px-2 py-1 rounded bg-[var(--admin-surface)] text-emerald-300 font-bold cursor-pointer"
                      >
                        {b.status === 'Published' ? 'Disable' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateCms((prev) => ({ ...prev, banners: prev.banners.filter((x) => x.id !== b.id) }))
                        }
                        className="p-1.5 rounded bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Promotional Banners & Storefront Offers (Shared DB CRUD) */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">
                  {isBn ? 'প্রমোশনাল ব্যানার' : 'Promotional Banners'}
                </h3>
              </div>
              <span className="font-mono text-xs text-[#60A5FA] font-bold">
                {promotionalBanners.filter((b) => b.isActive).length} Active / {promotionalBanners.length} Total
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <select
                value={promoBannerForm.placement}
                onChange={(e) => setPromoBannerForm((p) => ({ ...p, placement: e.target.value as PromotionalBannerItem['placement'] }))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="header_offer">Header Offer Strip</option>
                <option value="discount_poster">Discount Poster Card</option>
                <option value="hero_banner">Hero Promo Card</option>
                <option value="page_offer">Page Offer Slot</option>
              </select>
              <select
                value={promoBannerForm.targetPage || 'all'}
                onChange={(e) => setPromoBannerForm((p) => ({ ...p, targetPage: e.target.value }))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="all">{isBn ? 'সব পেজ (All)' : 'Target: All Pages'}</option>
                <option value="dress">{isBn ? 'ড্রেস পেজ (Dress)' : 'Target: Dress Page'}</option>
                <option value="skincare">{isBn ? 'স্কিনকেয়ার পেজ (Skincare)' : 'Target: Skincare Page'}</option>
                <option value="beauty_parlour">{isBn ? 'বিউটি পার্লার (Beauty Parlour)' : 'Target: Beauty Parlour'}</option>
              </select>
              <input
                type="text"
                value={promoBannerForm.title}
                onChange={(e) => setPromoBannerForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Offer Title *"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={promoBannerForm.discountText || ''}
                onChange={(e) => setPromoBannerForm((p) => ({ ...p, discountText: e.target.value }))}
                placeholder="Discount Text (e.g. Flat 20% Off)"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={promoBannerForm.badgeText || ''}
                onChange={(e) => setPromoBannerForm((p) => ({ ...p, badgeText: e.target.value }))}
                placeholder="Badge (e.g. FLASH SALE)"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <input
                type="text"
                value={promoBannerForm.ctaLabel || ''}
                onChange={(e) => setPromoBannerForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                placeholder="CTA Label (e.g. Shop Now)"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={promoBannerForm.imageUrl}
                  onChange={(e) => setPromoBannerForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="Poster Image URL"
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Banners',
                      onPicked: (url) => setPromoBannerForm((p) => ({ ...p, imageUrl: url })),
                    })
                  }
                  className="px-2.5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                >
                  {isBn ? 'গ্যালারি' : 'Choose from Gallery'}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!promoBannerForm.title.trim()) {
                    showCmsToast('Offer title is required.', true);
                    return;
                  }
                  const created: PromotionalBannerItem = {
                    ...promoBannerForm,
                    id: `promo-${Date.now()}`,
                    title: sanitizeHtml(promoBannerForm.title.trim(), false),
                    subtitle: promoBannerForm.subtitle ? sanitizeHtml(promoBannerForm.subtitle.trim(), false) : '',
                    ctaLink: sanitizeUrl(promoBannerForm.ctaLink || '/category/all'),
                    sortOrder: promotionalBanners.length + 1,
                    storeId,
                  };
                  onSavePromotionalBanners?.([created, ...promotionalBanners]);
                  setPromoBannerForm((p) => ({ ...p, title: '', subtitle: '' }));
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'প্রমো ব্যানার যুক্ত করুন' : 'Add Promotional Banner'}</span>
              </button>
            </div>

            {promotionalBanners.length > 0 && (
              <div className="space-y-2">
                {promotionalBanners.map((pb) => (
                  <div
                    key={pb.id}
                    className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      {pb.imageUrl && (
                        <img src={pb.imageUrl} alt={pb.title} className="w-12 h-12 rounded-lg object-cover border border-[var(--admin-border)]" />
                      )}
                      <div>
                        <div className="font-bold text-[var(--admin-text)] flex flex-wrap items-center gap-2">
                          <span>{pb.title}</span>
                          <span className="px-2 py-0.5 rounded bg-[#2563EB]/15 text-[#60A5FA] text-[10px] font-mono">
                            {pb.placement}
                          </span>
                          {pb.targetPage && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-mono">
                              {pb.targetPage}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">
                          {pb.badgeText ? `${pb.badgeText} · ` : ''}
                          {pb.discountText || ''} {pb.ctaLabel ? `· CTA: ${pb.ctaLabel}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSavePromotionalBanners?.(
                            promotionalBanners.map((item) =>
                              item.id === pb.id ? { ...item, isActive: !item.isActive } : item
                            )
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                          pb.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                        }`}
                      >
                        {pb.isActive ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSavePromotionalBanners?.(promotionalBanners.filter((item) => item.id !== pb.id))
                        }
                        className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* 4.7 PAGES & CONTENT                                                   */}
      {/* ===================================================================== */}
      {activeSection === 'website_content' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-4 p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Website Pages ({cms.pages.length})</h3>
              <button
                type="button"
                onClick={() => setIsCreatingPage(!isCreatingPage)}
                className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
              >
                + Create Page
              </button>
            </div>

            {isCreatingPage && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <input
                  type="text"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder="Page Title"
                  className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)]"
                />
                <input
                  type="text"
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  placeholder="page-slug"
                  className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] font-mono"
                />
                <select
                  value={newPageType}
                  onChange={(e) => setNewPageType(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)]"
                >
                  <option value="Custom Page">Custom Page</option>
                  <option value="About Us">About Us</option>
                  <option value="FAQ">FAQ</option>
                  <option value="Size Guide">Size Guide</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!canManagePages) {
                      showCmsToast(`Permission denied: ${userRole} cannot create website pages.`, true);
                      return;
                    }
                    if (!newPageTitle.trim()) return;
                    const created: WebsiteCmsPage = {
                      id: `pg-${Date.now()}`,
                      title: sanitizeHtml(newPageTitle.trim(), false),
                      slug: (newPageSlug || newPageTitle).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `page-${Date.now()}`,
                      type: newPageType,
                      contentBn: 'নতুন পেজের বাংলা কন্টেন্ট এখানে লিখুন...',
                      contentEn: 'Write English page content here...',
                      seoTitle: `${sanitizeHtml(newPageTitle.trim(), false)} | ALVINA`,
                      seoDescription: '',
                      robots: 'index,follow',
                      status: 'Draft',
                      updatedAt: new Date().toISOString().slice(0, 10),
                    };
                    updateCms((prev) => ({ ...prev, pages: [created, ...prev.pages] }), 'New CMS Page Created!');
                    setEditingPageId(created.id);
                    setIsCreatingPage(false);
                    setNewPageTitle('');
                    setNewPageSlug('');
                  }}
                  className="w-full py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Create Draft Page
                </button>
              </div>
            )}

            <div className="space-y-1.5 max-h-[460px] overflow-y-auto custom-scrollbar">
              {cms.pages.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setEditingPageId(pg.id)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                    activeCmsPage?.id === pg.id
                      ? 'bg-[var(--admin-surface)] border-[#2563EB]'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[var(--admin-border)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-[var(--admin-text)] truncate">{pg.title}</div>
                    <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">/page/{pg.slug}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[10px] font-bold text-[var(--admin-soft-text)]">
                    {normalizeWorkflowStatus(pg.status)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            {activeCmsPage && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--admin-text)]">{activeCmsPage.title}</h4>
                    <span className="font-mono text-[#60A5FA]">/page/{activeCmsPage.slug}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={normalizeWorkflowStatus(activeCmsPage.status)}
                      onChange={(e) => {
                        const nextStatus = e.target.value as ContentPublishStatus;
                        if (nextStatus === 'Published' && !canPublishWebsite) {
                          showCmsToast(`Permission denied: ${userRole} cannot publish website pages.`, true);
                          return;
                        }
                        if (nextStatus === 'Published') {
                          const report = validateBeforePublish({
                            entityType: 'website_page',
                            title: activeCmsPage.title,
                            slug: activeCmsPage.slug,
                            seoTitle: activeCmsPage.seoTitle || activeCmsPage.title,
                            seoDescription: activeCmsPage.seoDescription || activeCmsPage.contentEn,
                            bodyText: `${activeCmsPage.contentBn} ${activeCmsPage.contentEn}`,
                            existingSlugs: cms.pages.filter((p) => p.id !== activeCmsPage.id).map((p) => p.slug),
                            products,
                          });
                          if (!report.canPublish) {
                            const err = report.checks.find((c) => !c.passed && c.severity === 'error');
                            showCmsToast(err ? `Publish blocked: ${err.detail}` : 'Pre-publish validation failed.', true);
                            return;
                          }
                        }
                        updateCms(
                          (prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id
                                ? { ...p, status: nextStatus, updatedAt: new Date().toISOString().slice(0, 10) }
                                : p
                            ),
                            history: pushHistory(prev, activeCmsPage.title, activeCmsPage.status, `Status -> ${nextStatus}`),
                          }),
                          `Page status updated: ${nextStatus}`
                        );
                        recordStructuredVersion({
                          entityType: 'website_page',
                          entityId: activeCmsPage.id,
                          entityName: activeCmsPage.title,
                          slug: activeCmsPage.slug,
                          status: nextStatus,
                          editorName: userRole,
                          editorRole: userRole,
                          summary: `Workflow status set to ${nextStatus}`,
                          snapshot: { ...activeCmsPage, status: nextStatus },
                        });
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
                    >
                      {WORKFLOW_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPagePreviewOpen(!pagePreviewOpen)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text)] font-bold cursor-pointer"
                    >
                      {pagePreviewOpen ? 'Edit Content' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const previewHash = buildPreviewUrl('website_page', activeCmsPage.slug);
                        navigator.clipboard?.writeText(`${window.location.origin}/${previewHash}`);
                        window.location.hash = previewHash;
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] text-sky-300 font-bold flex items-center gap-1 cursor-pointer"
                      title="Open Shareable Preview URL"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Share Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!canManagePages) {
                          showCmsToast(`Permission denied: ${userRole} cannot duplicate pages.`, true);
                          return;
                        }
                        const clone: WebsiteCmsPage = {
                          ...activeCmsPage,
                          id: `pg-${Date.now()}`,
                          title: `${activeCmsPage.title} (Copy)`,
                          slug: `${activeCmsPage.slug}-copy`,
                          status: 'Draft',
                        };
                        updateCms((prev) => ({ ...prev, pages: [clone, ...prev.pages] }), 'Page Duplicated!');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-bold cursor-pointer"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!canPublishWebsite) {
                          showCmsToast(`Permission denied: ${userRole} cannot publish website pages.`, true);
                          return;
                        }
                        const nextStatus: ContentPublishStatus =
                          normalizeWorkflowStatus(activeCmsPage.status) === 'Published' ? 'Unpublished' : 'Published';
                        if (nextStatus === 'Published') {
                          const report = validateBeforePublish({
                            entityType: 'website_page',
                            title: activeCmsPage.title,
                            slug: activeCmsPage.slug,
                            seoTitle: activeCmsPage.seoTitle || activeCmsPage.title,
                            seoDescription: activeCmsPage.seoDescription || activeCmsPage.contentEn,
                            bodyText: `${activeCmsPage.contentBn} ${activeCmsPage.contentEn}`,
                            existingSlugs: cms.pages.filter((p) => p.id !== activeCmsPage.id).map((p) => p.slug),
                            products,
                          });
                          if (!report.canPublish) {
                            const err = report.checks.find((c) => !c.passed && c.severity === 'error');
                            showCmsToast(err ? `Publish blocked: ${err.detail}` : 'Pre-publish validation failed.', true);
                            return;
                          }
                        }
                        updateCms(
                          (prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id
                                ? { ...p, status: nextStatus, updatedAt: new Date().toISOString().slice(0, 10) }
                                : p
                            ),
                            history: pushHistory(prev, activeCmsPage.title, activeCmsPage.status, `Updated Status -> ${nextStatus}`),
                          }),
                          nextStatus === 'Unpublished' ? 'Page Unpublished!' : 'Page Published!'
                        );
                        recordStructuredVersion({
                          entityType: 'website_page',
                          entityId: activeCmsPage.id,
                          entityName: activeCmsPage.title,
                          slug: activeCmsPage.slug,
                          status: nextStatus,
                          editorName: userRole,
                          editorRole: userRole,
                          summary: `Status transitioned to ${nextStatus}`,
                          snapshot: { ...activeCmsPage, status: nextStatus },
                        });
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
                    >
                      {normalizeWorkflowStatus(activeCmsPage.status) === 'Published' ? 'Unpublish' : 'Publish Page'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!canManagePages) {
                          showCmsToast(`Permission denied: ${userRole} cannot archive pages.`, true);
                          return;
                        }
                        updateCms(
                          (prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id ? { ...p, status: 'Archived' } : p
                            ),
                          }),
                          'Page Archived'
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text-muted)] font-bold cursor-pointer"
                    >
                      Archive
                    </button>
                  </div>
                </div>

                {pagePreviewOpen ? (
                  <div className="p-6 rounded-xl bg-white text-[#1f1626] space-y-3">
                    <h2 className="font-serif text-xl font-bold">{activeCmsPage.title}</h2>
                    <p className="text-sm text-neutral-700 leading-relaxed">{activeCmsPage.contentBn}</p>
                    <p className="text-sm text-neutral-500 border-t border-pink-100 pt-3">{activeCmsPage.contentEn}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={activeCmsPage.title}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id ? { ...p, title: sanitizeHtml(e.target.value, false) } : p
                            ),
                          }))
                        }
                        className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                      <input
                        type="text"
                        value={activeCmsPage.slug}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id ? { ...p, slug: e.target.value } : p
                            ),
                          }))
                        }
                        className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">Bangla Content (বাংলা কন্টেন্ট)</label>
                      <textarea
                        rows={4}
                        value={activeCmsPage.contentBn}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id ? { ...p, contentBn: sanitizeHtml(e.target.value, false) } : p
                            ),
                          }))
                        }
                        className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text)] mb-1 font-semibold">English Content</label>
                      <textarea
                        rows={4}
                        value={activeCmsPage.contentEn}
                        onChange={(e) =>
                          updateCms((prev) => ({
                            ...prev,
                            pages: prev.pages.map((p) =>
                              p.id === activeCmsPage.id ? { ...p, contentEn: sanitizeHtml(e.target.value, false) } : p
                            ),
                          }))
                        }
                        className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.8 POLICIES & INFORMATION (Separate Bangla / English Management)     */}
      {/* ===================================================================== */}
      {activeSection === 'website_policies' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Store Policies</h3>
            </div>
            <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setPolicyLangTab('bn')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  policyLangTab === 'bn' ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                বাংলা (Bangla)
              </button>
              <button
                type="button"
                onClick={() => setPolicyLangTab('en')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  policyLangTab === 'en' ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cms.pages
              .filter((p) =>
                ['Delivery Information', 'Return & Exchange Policy', 'Privacy Policy', 'Terms & Conditions', 'Size Guide'].includes(
                  p.type
                )
              )
              .map((policy) => (
                <div key={policy.id} className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--admin-text)]">{policy.title}</span>
                    <span className="font-mono text-[10px] text-emerald-400">{policy.status}</span>
                  </div>
                  <textarea
                    rows={4}
                    value={policyLangTab === 'bn' ? policy.contentBn : policy.contentEn}
                    onChange={(e) => {
                      if (!canManagePages) {
                        showCmsToast('Permission denied: manage_website_pages required.', true);
                        return;
                      }
                      const val = sanitizeHtml(e.target.value);
                      updateCms((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p) =>
                          p.id === policy.id
                            ? policyLangTab === 'bn'
                              ? { ...p, contentBn: val }
                              : { ...p, contentEn: val }
                            : p
                        ),
                      }));
                    }}
                    disabled={!canManagePages}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] disabled:opacity-60"
                  />
                </div>
              ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (!canPublishWebsite) {
                  showCmsToast('Permission denied: publish_website required to publish policies.', true);
                  return;
                }
                updateCms((p) => p, 'All Policies Updated & Synced!');
              }}
              className={`px-5 py-2.5 rounded-xl font-bold ${
                canPublishWebsite ? 'bg-[#2563EB] text-white cursor-pointer' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] cursor-not-allowed'
              }`}
            >
              Publish Policies
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.9 CATEGORY PAGE DESIGN                                              */}
      {/* ===================================================================== */}
      {activeSection === 'category_page_design' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Category Page Layout, Filters & SEO</h3>
            <button
              type="button"
              onClick={() => {
                if (!canEditProductDesign) {
                  showCmsToast('Permission denied: edit_product_page_design required.', true);
                  return;
                }
                updateCms((p) => p, 'Category Page Design Saved!');
              }}
              className={`px-4 py-2 rounded-xl font-bold ${
                canEditProductDesign ? 'bg-[#2563EB] text-white cursor-pointer' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] cursor-not-allowed'
              }`}
            >
              Save Category Design
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Category Banner Title</label>
              <input
                type="text"
                value={cms.categoryDesign.bannerTitle}
                disabled={!canEditProductDesign}
                onChange={(e) =>
                  canEditProductDesign &&
                  updateCms((p) => ({
                    ...p,
                    categoryDesign: { ...p.categoryDesign, bannerTitle: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Category Banner Image</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cms.categoryDesign.bannerImage}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      categoryDesign: { ...p.categoryDesign, bannerImage: e.target.value },
                    }))
                  }
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Banners',
                      onPicked: (url) =>
                        updateCms((p) => ({
                          ...p,
                          categoryDesign: { ...p.categoryDesign, bannerImage: url },
                        })),
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                >
                  {isBn ? 'গ্যালারি থেকে বাছাই' : 'Choose from Gallery'}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[var(--admin-text)] mb-1 font-semibold">Category Description</label>
            <textarea
              rows={2}
              value={cms.categoryDesign.description}
              onChange={(e) =>
                updateCms((p) => ({
                  ...p,
                  categoryDesign: { ...p.categoryDesign, description: e.target.value },
                }))
              }
              className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Product Grid Columns</label>
              <select
                value={cms.categoryDesign.gridColumns}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    categoryDesign: { ...p.categoryDesign, gridColumns: Number(e.target.value) as 2 | 3 | 4 },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value={2}>2 Columns (Editorial)</option>
                <option value={3}>3 Columns (Balanced)</option>
                <option value={4}>4 Columns (High Density)</option>
              </select>
            </div>

            <label className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="text-[var(--admin-text)] font-semibold">Enable Sorting Bar</span>
              <input
                type="checkbox"
                checked={cms.categoryDesign.enableSorting}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    categoryDesign: { ...p.categoryDesign, enableSorting: e.target.checked },
                  }))
                }
                className="accent-[#2563EB]"
              />
            </label>

            <label className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="text-[var(--admin-text)] font-semibold">Enable Filter Sidebar</span>
              <input
                type="checkbox"
                checked={cms.categoryDesign.enableFilters}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    categoryDesign: { ...p.categoryDesign, enableFilters: e.target.checked },
                  }))
                }
                className="accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Category SEO Title</label>
              <input
                type="text"
                value={cms.categoryDesign.categorySeoTitle}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    categoryDesign: { ...p.categoryDesign, categorySeoTitle: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Category SEO Description</label>
              <input
                type="text"
                value={cms.categoryDesign.categorySeoDescription}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    categoryDesign: { ...p.categoryDesign, categorySeoDescription: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
            </div>
          </div>

          {/* Dress Categories Showcase Grid Controls */}
          {(() => {
            const dGrid = cms.dressCategoryGrid || getDefaultWebsiteCmsState().dressCategoryGrid!;
            return (
              <div className="pt-4 border-t border-[var(--admin-border)] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--admin-text)]">Dress Categories Showcase Grid (Below Hero)</h4>
                    <p className="text-[11px] text-[var(--admin-text-muted)]">Customize card sizing, aspect ratio, object-fit, columns, label overlay, and style.</p>
                  </div>
                  <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dGrid.enabled}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), enabled: e.target.checked },
                        }))
                      }
                      className="accent-[#2563EB]"
                    />
                    Grid Visible
                  </label>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="col-span-2">
                    <label className="block mb-1 font-semibold">Grid Heading</label>
                    <input
                      type="text"
                      value={dGrid.heading}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), heading: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">Card Size Preset</label>
                    <select
                      value={dGrid.cardSizePreset}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), cardSizePreset: e.target.value as any },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">Aspect Ratio</label>
                    <select
                      value={dGrid.aspectRatio}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), aspectRatio: e.target.value as any },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value="1:1">1:1 Square</option>
                      <option value="3:4">3:4 Portrait</option>
                      <option value="4:3">4:3 Landscape</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">Desktop Columns</label>
                    <select
                      value={dGrid.columns}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), columns: Number(e.target.value) as any },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value={2}>2 Cols</option>
                      <option value={3}>3 Cols</option>
                      <option value={4}>4 Cols</option>
                      <option value={5}>5 Cols</option>
                      <option value={6}>6 Cols</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">Card Style</label>
                    <select
                      value={dGrid.cardStyle}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), cardStyle: e.target.value as any },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value="minimal">Minimal</option>
                      <option value="bordered">Bordered</option>
                      <option value="elevated">Elevated</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">Label Position</label>
                    <select
                      value={dGrid.labelPosition}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), labelPosition: e.target.value as any },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value="below">Below Image</option>
                      <option value="overlay">Overlay on Image</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold">Object Fit</label>
                    <select
                      value={dGrid.objectFit}
                      onChange={(e) =>
                        updateCms((p) => ({
                          ...p,
                          dressCategoryGrid: { ...(p.dressCategoryGrid || dGrid), objectFit: e.target.value as any },
                        }))
                      }
                      className="w-full px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.10 REUSABLE PRODUCT PAGE DESIGN TEMPLATE                            */}
      {/* ===================================================================== */}
      {activeSection === 'product_page_design' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Product Page Template</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!canEditProductDesign) {
                    showCmsToast('Permission denied: edit_product_page_design required.', true);
                    return;
                  }
                  updateCms((p) => p, 'Reusable Product Template Saved!');
                }}
                className={`px-4 py-2 rounded-xl font-bold ${
                  canEditProductDesign ? 'bg-[#2563EB] text-white cursor-pointer' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] cursor-not-allowed'
                }`}
              >
                Save Template
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Product Gallery Layout</label>
                <select
                  value={cms.productDesign.galleryLayout}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      productDesign: { ...p.productDesign, galleryLayout: e.target.value as any },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                >
                  <option value="Left Thumbnails">Left Thumbnails + Main Stage</option>
                  <option value="Bottom Thumbnails">Bottom Thumbnails</option>
                  <option value="2-Column Grid">2-Column Editorial Gallery</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Trust Badges Message</label>
                <input
                  type="text"
                  value={cms.productDesign.trustBadgesText}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      productDesign: { ...p.productDesign, trustBadgesText: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {[
                { key: 'showProductName', label: 'Product Name' },
                { key: 'showPrice', label: 'Price' },
                { key: 'showDiscount', label: 'Discount' },
                { key: 'showSizeSelector', label: 'Size Selector' },
                { key: 'showColorSelector', label: 'Color Selector' },
                { key: 'showStockStatus', label: 'Stock Status' },
                { key: 'showQuantity', label: 'Quantity' },
                { key: 'showAddToCart', label: 'Add to Cart' },
                { key: 'showBuyNow', label: 'Buy Now' },
                { key: 'showDeliveryInfo', label: 'Delivery Info' },
                { key: 'showDescription', label: 'Description' },
                { key: 'showSpecifications', label: 'Specifications' },
                { key: 'showSizeGuide', label: 'Size Guide' },
                { key: 'showReviews', label: 'Reviews' },
                { key: 'showRelatedProducts', label: 'Related Products' },
                { key: 'showTrustInfo', label: 'Trust Info' },
              ].map((fld) => (
                <label
                  key={fld.key}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-[var(--admin-text)] truncate">{fld.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean((cms.productDesign as any)[fld.key])}
                    onChange={(e) =>
                      updateCms((p) => ({
                        ...p,
                        productDesign: { ...p.productDesign, [fld.key]: e.target.checked },
                      }))
                    }
                    className="accent-[#2563EB]"
                  />
                </label>
              ))}
            </div>

            {/* Live Dynamic Product Template Test Binding */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--admin-soft-text)]">Test Dynamic Product Binding (Real Shared Database)</span>
                <select
                  value={templatePreviewProductId}
                  onChange={(e) => setTemplatePreviewProductId(Number(e.target.value))}
                  className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)]"
                >
                  {products.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name} (৳{pr.price})
                    </option>
                  ))}
                </select>
              </div>
              {(() => {
                const sample = products.find((p) => p.id === templatePreviewProductId) || products[0];
                if (!sample) return null;
                return (
                  <div className="flex items-center gap-4 pt-2">
                    <img src={sample.image} alt={sample.name} className="w-16 h-16 rounded-lg object-cover" />
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">{sample.name}</div>
                      <div className="text-[var(--admin-text-muted)]">
                        Category: {sample.category} · Stock: {sample.stock} · Price: ৳{sample.price}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.11 CART & CHECKOUT DESIGN                                           */}
      {/* ===================================================================== */}
      {activeSection === 'checkout_design' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Cart & Checkout Design</h3>
            </div>
            <button
              type="button"
              onClick={() => updateCms((p) => p, 'Cart & Checkout Design Saved!')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
            >
              Save Checkout Design
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Security Rule Active: Visual design switches never bypass phone/address validation, live server price calculation, or positive total verification.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Cart Layout</label>
              <select
                value={cms.checkoutDesign.cartLayout}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    checkoutDesign: { ...p.checkoutDesign, cartLayout: e.target.value as any },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="Slide Drawer">Slide Drawer</option>
                <option value="Dedicated Cart Page">Dedicated Cart Page</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Checkout Layout</label>
              <select
                value={cms.checkoutDesign.checkoutLayout}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    checkoutDesign: { ...p.checkoutDesign, checkoutLayout: e.target.value as any },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="1-Page Fast COD">1-Page Fast COD</option>
                <option value="2-Column Split Checkout">2-Column Split Checkout</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Inside Dhaka Fee (৳)</label>
              <input
                type="number"
                min={0}
                value={cms.checkoutDesign.insideDhakaFee}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    checkoutDesign: { ...p.checkoutDesign, insideDhakaFee: Math.max(0, Number(e.target.value)) },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Outside Dhaka Fee (৳)</label>
              <input
                type="number"
                min={0}
                value={cms.checkoutDesign.outsideDhakaFee}
                onChange={(e) =>
                  updateCms((p) => ({
                    ...p,
                    checkoutDesign: { ...p.checkoutDesign, outsideDhakaFee: Math.max(0, Number(e.target.value)) },
                  }))
                }
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { key: 'showEmailField', label: 'Optional Email Field' },
              { key: 'showDeliveryNoteField', label: 'Delivery Note Field' },
              { key: 'enableDeliveryAreaSelection', label: 'Area Fee Selection' },
              { key: 'showCouponField', label: 'Coupon Field' },
              { key: 'showReferralDiscount', label: '5% Referral Discount' },
              { key: 'showOrderSummary', label: 'Order Summary Box' },
              { key: 'requireTermsAgreement', label: 'Terms Agreement' },
            ].map((chk) => (
              <label
                key={chk.key}
                className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer"
              >
                <span className="text-[var(--admin-text)]">{chk.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((cms.checkoutDesign as any)[chk.key])}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      checkoutDesign: { ...p.checkoutDesign, [chk.key]: e.target.checked },
                    }))
                  }
                  className="accent-[#2563EB]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.12 FOOTER MANAGEMENT                                                */}
      {/* ===================================================================== */}
      {activeSection === 'website_footer' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Footer Information, Social Links & Payment Icons</h3>
            <button
              type="button"
              onClick={() => updateCms((p) => p, 'Footer Settings Saved!')}
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
            >
              Save Footer
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              value={cms.footer.businessName}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, businessName: e.target.value } }))}
              placeholder="Business Name"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <input
              type="text"
              value={cms.footer.copyrightText}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, copyrightText: e.target.value } }))}
              placeholder="Copyright Line"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <input
              type="text"
              value={cms.footer.phone}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, phone: e.target.value } }))}
              placeholder="Phone"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
            />
            <input
              type="text"
              value={cms.footer.email}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, email: e.target.value } }))}
              placeholder="Email"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <input
              type="text"
              value={cms.footer.address}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, address: e.target.value } }))}
              placeholder="Showroom / Business Address"
              className="md:col-span-2 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <input
              type="text"
              value={cms.footer.facebookUrl}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, facebookUrl: e.target.value } }))}
              placeholder="Facebook URL"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
            />
            <input
              type="text"
              value={cms.footer.instagramUrl}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, instagramUrl: e.target.value } }))}
              placeholder="Instagram URL"
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
            />
            <input
              type="text"
              value={cms.footer.whatsappNumber || ''}
              onChange={(e) => updateCms((p) => ({ ...p, footer: { ...p.footer, whatsappNumber: e.target.value } }))}
              placeholder="WhatsApp Support Number (e.g. 8801XXXXXXXXX)"
              className="md:col-span-2 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            {(['cod', 'bkash', 'nagad', 'rocket', 'card', 'bank'] as const).map((pm) => (
              <label
                key={pm}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(cms.footer.paymentIcons[pm])}
                  onChange={(e) =>
                    updateCms((p) => ({
                      ...p,
                      footer: {
                        ...p.footer,
                        paymentIcons: { ...p.footer.paymentIcons, [pm]: e.target.checked },
                      },
                    }))
                  }
                  className="accent-[#2563EB]"
                />
                <span className="uppercase font-bold text-[var(--admin-text)]">{pm} Icon</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.13 SEO, SITEMAP, ROBOTS, STRUCTURED DATA & BROKEN LINK REPORT       */}
      {/* ===================================================================== */}
      {activeSection === 'seo_management' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface-alt)] p-2 rounded-2xl border border-[var(--admin-border)]">
            {[
              { id: 'global', label: 'Global SEO & OG' },
              { id: 'sitemap', label: 'XML Sitemap & Robots.txt' },
              { id: 'schema', label: 'Structured Data (JSON-LD)' },
              { id: 'broken', label: `Broken Link Report (${brokenLinkReport.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSeoTab(t.id as any)}
                className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                  seoTab === t.id ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {seoTab === 'global' && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
              {!canManageSeo && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold">
                  Read-only mode: `manage_seo` permission is required to modify global SEO metadata.
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Global Meta Title</label>
                  <input
                    type="text"
                    value={cms.seo.globalTitle}
                    disabled={!canManageSeo}
                    onChange={(e) =>
                      canManageSeo && updateCms((p) => ({ ...p, seo: { ...p.seo, globalTitle: e.target.value } }))
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Canonical Base URL</label>
                  <input
                    type="text"
                    value={cms.seo.canonicalBaseUrl}
                    disabled={!canManageSeo}
                    onChange={(e) =>
                      canManageSeo &&
                      updateCms((p) => ({
                        ...p,
                        seo: { ...p.seo, canonicalBaseUrl: sanitizeUrl(e.target.value) || e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono disabled:opacity-60"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Global Meta Description</label>
                <textarea
                  rows={2}
                  value={cms.seo.globalDescription}
                  disabled={!canManageSeo}
                  onChange={(e) =>
                    canManageSeo &&
                    updateCms((p) => ({ ...p, seo: { ...p.seo, globalDescription: e.target.value } }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] disabled:opacity-60"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Global SEO Keywords</label>
                  <input
                    type="text"
                    value={cms.seo.globalKeywords || ''}
                    disabled={!canManageSeo}
                    onChange={(e) =>
                      canManageSeo &&
                      updateCms((p) => ({ ...p, seo: { ...p.seo, globalKeywords: e.target.value } }))
                    }
                    placeholder="women fashion, dress, skincare, bangladesh"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] disabled:opacity-60"
                  />
                </div>
                <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-[var(--admin-text)]">Enable XML Sitemap Generation</span>
                  <input
                    type="checkbox"
                    checked={cms.seo.sitemapEnabled !== false}
                    disabled={!canManageSeo}
                    onChange={(e) =>
                      canManageSeo &&
                      updateCms((p) => ({ ...p, seo: { ...p.seo, sitemapEnabled: e.target.checked } }))
                    }
                    className="accent-[#2563EB]"
                  />
                </label>
              </div>
            </div>
          )}

          {seoTab === 'sitemap' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-[var(--admin-text)]">Auto-Generated XML Sitemap (Indexable Pages + Products)</h4>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([generatedSitemapXml], { type: 'application/xml' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'sitemap.xml';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download sitemap.xml</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-72">
                  {generatedSitemapXml}
                </pre>
              </div>

              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <h4 className="font-bold text-[var(--admin-text)]">Robots.txt Configuration</h4>
                <textarea
                  rows={10}
                  value={cms.seo.robotsTxt}
                  disabled={!canManageSeo}
                  onChange={(e) =>
                    canManageSeo && updateCms((p) => ({ ...p, seo: { ...p.seo, robotsTxt: e.target.value } }))
                  }
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-soft-text)] font-mono disabled:opacity-60"
                />
              </div>
            </div>
          )}

          {seoTab === 'schema' && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-[var(--admin-text)]">Structured Data (Organization · BreadcrumbList · Product Schema)</h4>
                <select
                  value={seoProductId}
                  onChange={(e) => setSeoProductId(Number(e.target.value))}
                  className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      Product Schema: {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <pre className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-mono text-sky-300 overflow-x-auto max-h-80">
                {generatedJsonLd}
              </pre>
            </div>
          )}

          {seoTab === 'broken' && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <h4 className="font-bold text-[var(--admin-text)]">Broken Link & Missing Asset Scanner</h4>
              {brokenLinkReport.length === 0 ? (
                <div className="p-6 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>কোনো ব্রোকেন লিংক পাওয়া যায়নি! সব মেনু, পেজ ও ব্যানার লিংক সঠিক আছে।</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {brokenLinkReport.map((b, i) => (
                    <div key={i} className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[var(--admin-text)]">{b.source}</div>
                        <div className="text-rose-300">{b.reason}</div>
                      </div>
                      <span className="font-mono text-[var(--admin-soft-text)]">{b.link}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.14 SITE ASSETS                                                      */}
      {/* ===================================================================== */}
      {activeSection === 'site_assets' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Site Assets (Images, Logos, Icons, Banners, Videos, Documents, Fonts)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                value={newAssetForm.name}
                onChange={(e) => setNewAssetForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Asset Name *"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
              <select
                value={newAssetForm.assetType}
                onChange={(e) => setNewAssetForm((p) => ({ ...p, assetType: e.target.value as any }))}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              >
                <option value="Image">Image</option>
                <option value="Logo">Logo</option>
                <option value="Icon">Icon</option>
                <option value="Banner">Banner</option>
                <option value="Video">Video</option>
                <option value="Document">Document (PDF)</option>
                <option value="Font">Licensed Web Font</option>
              </select>
              <input
                type="text"
                value={newAssetForm.url}
                onChange={(e) => setNewAssetForm((p) => ({ ...p, url: e.target.value }))}
                placeholder="Asset URL or pick from Media Library"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMediaTarget({
                      folder: 'Logos',
                      onPicked: (url, nm) =>
                        setNewAssetForm((p) => ({ ...p, url, name: p.name || nm || 'Site Asset' })),
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-bold cursor-pointer"
                >
                  Pick
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!newAssetForm.name.trim() || !newAssetForm.url.trim()) return;
                    const item: WebsiteAssetItem = {
                      id: `ast-${Date.now()}`,
                      ...newAssetForm,
                      uploadedAt: new Date().toISOString().slice(0, 10),
                    };
                    updateCms((p) => ({ ...p, siteAssets: [item, ...p.siteAssets] }), 'Site Asset Added!');
                    setNewAssetForm({ name: '', assetType: 'Image', url: '', licenseNote: '' });
                  }}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  + Add Asset
                </button>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Image', 'Logo', 'Icon', 'Banner', 'Video', 'Document', 'Font'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAssetFilter(t)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    assetFilter === t ? 'bg-[#2563EB] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={assetSearch}
              onChange={(e) => setAssetSearch(e.target.value)}
              placeholder="Search site assets..."
              className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {cms.siteAssets
              .filter(
                (a) =>
                  (assetFilter === 'All' || a.assetType === assetFilter) &&
                  (!assetSearch.trim() || a.name.toLowerCase().includes(assetSearch.toLowerCase()))
              )
              .map((asset) => {
                const isUsedInSite =
                  asset.url === cms.header.logoUrl ||
                  asset.url === cms.footer.logoUrl ||
                  cms.banners.some((b) => b.desktopImage === asset.url || b.mobileImage === asset.url);

                return (
                  <div key={asset.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--admin-text)] truncate">{asset.name}</div>
                      <div className="text-[11px] text-[#60A5FA] font-mono">
                        {asset.assetType} · {asset.uploadedAt}
                      </div>
                      {asset.licenseNote && <div className="text-[10px] text-[var(--admin-text-muted)]">{asset.licenseNote}</div>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setAssetPreview(asset)}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                        title="Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(asset.url);
                          toastManager.info(isBn ? 'এসেট URL কপি হয়েছে!' : 'Asset URL copied to clipboard.');
                        }}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] cursor-pointer"
                        title="Copy URL"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isUsedInSite) {
                            toastManager.warning(
                              isBn
                                ? 'এই এসেটটি হেডার/ফুটার বা ব্যানারে ব্যবহৃত হচ্ছে — আগে রিপ্লেস করুন।'
                                : 'This asset is used in an active section. Replace it before deleting.'
                            );
                            return;
                          }
                          updateCms(
                            (p) => ({ ...p, siteAssets: p.siteAssets.filter((x) => x.id !== asset.id) }),
                            isBn ? 'অব্যবহৃত সাইট এসেট মুছে ফেলা হয়েছে।' : 'Unused site asset removed!'
                          );
                        }}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                        title={isUsedInSite ? 'Used in active Website section' : 'Delete Unused'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4.15 WEBSITE PREVIEW (Desktop/Tablet/Mobile, All Routes, Draft Mode)  */}
      {/* ===================================================================== */}
      {activeSection === 'website_preview' && (
        <PublicStorefrontViewer
          products={products}
          orders={orders}
          landings={landings}
          coupons={coupons}
          reviews={reviews}
          promotionalBanners={promotionalBanners}
          sizeGuides={sizeGuides}
          homepageSections={homepageSections}
          shopLookConfig={shopLookConfig}
          websiteCollections={websiteCollections}
          membershipTiers={membershipTiers}
          offerCampaigns={offerCampaigns}
          deliveryConfig={deliveryConfig}
          paymentConfig={paymentConfig}
          productDisplayConfig={productDisplayConfig}
          bankMfsAccounts={bankMfsAccounts}
          storeId={storeId}
          lang={lang}
          onNotify={(type, msg) => toastManager.show(type, msg)}
          onSaveOrder={onSaveOrder}
          onCustomerRegistered={onCustomerRegistered}
          onCartSessionUpdated={onCartSessionUpdated}
          onNewsletterSubscribed={onNewsletterSubscribed}
        />
      )}

      {/* ===================================================================== */}
      {/* 4.16 WEBSITE PUBLISHING HISTORY                                       */}
      {/* ===================================================================== */}
      {activeSection === 'publishing_history' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-4 border-b border-[var(--admin-border)]">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Website Publishing History & Safe Restore</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-4">Page / Module</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4">Editor</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Previous Version</th>
                  <th className="py-3 px-4">Published Version</th>
                  <th className="py-3 px-4 text-right">Restore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {cms.history.map((h) => (
                  <tr key={h.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-4 font-bold text-[var(--admin-text)]">{h.page}</td>
                    <td className="py-3 px-4 font-mono text-[#60A5FA] font-bold">{h.version}</td>
                    <td className="py-3 px-4 text-[var(--admin-text)]">{h.editor}</td>
                    <td className="py-3 px-4 font-mono text-[var(--admin-text)]">{h.date}</td>
                    <td className="py-3 px-4 text-[var(--admin-text-muted)]">{h.previousVersionSummary}</td>
                    <td className="py-3 px-4 text-emerald-300">{h.publishedVersionSummary}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          if (!canRestoreVersion) {
                            showCmsToast(`Permission denied: ${userRole} cannot restore previous versions.`, true);
                            return;
                          }
                          updateCms(
                            (prev) => ({
                              ...prev,
                              homepagePublishedSections:
                                h.snapshot.homepagePublishedSections || prev.homepagePublishedSections,
                              homepageDraftSections:
                                h.snapshot.homepagePublishedSections || prev.homepageDraftSections,
                              header: h.snapshot.header || prev.header,
                              footer: h.snapshot.footer || prev.footer,
                              history: pushHistory(prev, h.page, 'Current', `Restored ${h.version}`),
                            }),
                            `${h.version} Restored Successfully!`
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[#1D4ED8] text-[var(--admin-soft-text)] hover:text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isPublicWebsiteOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-6xl mx-auto">
            <PublicStorefrontViewer
              products={products}
              orders={orders}
              landings={landings}
              coupons={coupons}
              reviews={reviews}
              promotionalBanners={promotionalBanners}
              sizeGuides={sizeGuides}
              homepageSections={homepageSections}
              shopLookConfig={shopLookConfig}
              websiteCollections={websiteCollections}
              membershipTiers={membershipTiers}
              offerCampaigns={offerCampaigns}
              deliveryConfig={deliveryConfig}
              paymentConfig={paymentConfig}
              productDisplayConfig={productDisplayConfig}
              bankMfsAccounts={bankMfsAccounts}
              storeId={storeId}
              lang={lang}
              onNotify={(type, msg) => toastManager.show(type, msg)}
              onSaveOrder={onSaveOrder}
              onCustomerRegistered={onCustomerRegistered}
              onCartSessionUpdated={onCartSessionUpdated}
              onNewsletterSubscribed={onNewsletterSubscribed}
              onClose={() => setIsPublicWebsiteOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Banner Preview Modal */}
      {previewBanner && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4"
          onClick={() => setPreviewBanner(null)}
        >
          <div
            className="max-w-2xl w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[var(--admin-text)] text-sm">{previewBanner.title}</h4>
              <button type="button" onClick={() => setPreviewBanner(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={previewBanner.desktopImage} alt="" className="w-full h-56 object-cover rounded-xl" />
            <div className="text-[var(--admin-text)]">{previewBanner.subtitle}</div>
          </div>
        </div>
      )}

      {/* Site Asset Preview Modal */}
      {assetPreview && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4"
          onClick={() => setAssetPreview(null)}
        >
          <div
            className="max-w-lg w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[var(--admin-text)]">{assetPreview.name}</h4>
              <button type="button" onClick={() => setAssetPreview(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {(assetPreview.assetType === 'Image' ||
              assetPreview.assetType === 'Logo' ||
              assetPreview.assetType === 'Banner') && (
              <img src={assetPreview.url} alt="" className="w-full h-56 object-contain rounded-xl bg-black/40" />
            )}
            <div className="font-mono text-[var(--admin-soft-text)] break-all">{assetPreview.url}</div>
          </div>
        </div>
      )}

      {/* Central MediaPickerModal */}
      <MediaPickerModal
        isOpen={Boolean(mediaTarget)}
        multiple={false}
        defaultFolder={mediaTarget?.folder || 'Banners'}
        lang={lang}
        onClose={() => setMediaTarget(null)}
        onSelect={(recs) => {
          if (recs[0] && mediaTarget) {
            mediaTarget.onPicked(recs[0].storagePath, recs[0].originalFileName);
          }
          setMediaTarget(null);
        }}
      />
    </div>
  );
};
