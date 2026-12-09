/**
 * ALVINA ERP - WEBSITE MODULE RESTRUCTURED NAVIGATION & GROUP ARCHITECTURE
 * Maps the 6 compact Sidebar Groups and 23 functional child pages to existing
 * canonical routes, components, and RBAC rules with zero function loss.
 */

import type { NavPageItem } from './navigation.ts';

export type WebsiteGroupId =
  | 'overview'
  | 'customers_orders'
  | 'store_catalog'
  | 'offers_promotions'
  | 'website_editor'
  | 'communication_services';

export type WebsiteGroupRouteId =
  | 'website_group_overview'
  | 'website_group_customers_orders'
  | 'website_group_store_catalog'
  | 'website_group_offers_promotions'
  | 'website_group_website_editor'
  | 'website_group_communication_services';

export interface WebsiteNavItem extends NavPageItem {
  stableId: string;
  groupId: WebsiteGroupId;
  descriptionEn: string;
  descriptionBn: string;
  routeName: string;
  url: string;
  componentName: string;
  permission: string;
  breadcrumbEn: string[];
  breadcrumbBn: string[];
  visibilityCondition?: string;
}

export interface WebsiteGroupDefinition {
  groupId: WebsiteGroupId;
  groupRouteId: WebsiteGroupRouteId;
  stableId: string;
  order: number;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  iconName: string;
  defaultTargetPageId: string;
  items: WebsiteNavItem[];
}

export interface FutureOfferCapabilitySlot {
  id: string;
  titleEn: string;
  titleBn: string;
  permission: string;
  implemented: boolean;
}

/**
 * Extensible registry for future authorized Offers & Promotions capabilities.
 * Hidden until implemented and explicitly authorized.
 */
export const FUTURE_OFFER_CAPABILITY_SLOTS: FutureOfferCapabilitySlot[] = [
  { id: 'website.offers.flash_deals', titleEn: 'Flash Deals', titleBn: 'ফ্ল্যাশ ডিল', permission: 'manage_website_pages', implemented: false },
  { id: 'website.offers.bundle_offers', titleEn: 'Bundle Offers', titleBn: 'বান্ডেল অফার', permission: 'manage_website_pages', implemented: false },
  { id: 'website.offers.bogo', titleEn: 'BOGO Deals', titleBn: 'বাই ওয়ান গেট ওয়ান', permission: 'manage_website_pages', implemented: false },
  { id: 'website.offers.tier_pricing', titleEn: 'Tier Pricing', titleBn: 'টিয়ার প্রাইসিং', permission: 'manage_website_pages', implemented: false },
  { id: 'website.offers.auto_discounts', titleEn: 'Auto Discounts', titleBn: 'অটো ডিসকাউন্ট', permission: 'manage_website_pages', implemented: false },
  { id: 'website.offers.free_shipping', titleEn: 'Free Shipping Rules', titleBn: 'ফ্রি ডেলিভারি নিয়ম', permission: 'manage_website_pages', implemented: false },
];

export const WEBSITE_GROUPS: WebsiteGroupDefinition[] = [
  {
    groupId: 'overview',
    groupRouteId: 'website_group_overview',
    stableId: 'website.group.overview',
    order: 1,
    titleEn: 'Overview',
    titleBn: 'ওভারভিউ',
    descriptionEn: 'Storefront sales performance, customer conversions, traffic trends, and live site status.',
    descriptionBn: 'ওয়েবসাইটের বিক্রয়, অর্ডার, ক্রেতা, ট্রাফিক ও কনভার্সন পারফরম্যান্স সারসংক্ষেপ।',
    iconName: 'LayoutDashboard',
    defaultTargetPageId: 'website_overview',
    items: [
      {
        stableId: 'website.overview',
        id: 'website_overview',
        groupId: 'overview',
        groupEn: 'Overview',
        groupBn: 'ওভারভিউ',
        titleEn: 'Website Overview',
        titleBn: 'ওয়েবসাইট ওভারভিউ',
        descriptionEn: '19 live storefront KPIs, revenue trends, conversion funnels, and quick CMS shortcuts.',
        descriptionBn: '১৯টি লাইভ মেট্রিক্স, সেলস ট্রেন্ড, কনভার্সন ও দ্রুত এডিটিং অ্যাক্সেস।',
        iconName: 'LayoutDashboard',
        routeName: 'website.overview',
        url: '/website/overview',
        componentName: 'WebsiteCmsFullView + WebsiteOverviewAnalytics',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Overview', 'Website Overview'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওভারভিউ', 'ওয়েবসাইট ওভারভিউ'],
        keywords: ['cms', 'storefront', 'analytics', 'kpi', 'overview', 'dashboard'],
      },
    ],
  },
  {
    groupId: 'customers_orders',
    groupRouteId: 'website_group_customers_orders',
    stableId: 'website.group.customers_orders',
    order: 2,
    titleEn: 'Customers & Orders',
    titleBn: 'ক্রেতা ও অর্ডার',
    descriptionEn: 'Manage storefront orders, customer accounts, active & abandoned carts, wishlists, feedback, inquiries, and reviews.',
    descriptionBn: 'অনলাইন অর্ডার, ক্রেতা প্রোফাইল, কার্ট, উইশলিস্ট, ফিডব্যাক, মেসেজ ও রিভিউ পরিচালনা।',
    iconName: 'UsersRound',
    defaultTargetPageId: 'website_group_customers_orders',
    items: [
      {
        stableId: 'website.orders',
        id: 'website_orders',
        groupId: 'customers_orders',
        groupEn: 'Customers & Orders',
        groupBn: 'ক্রেতা ও অর্ডার',
        titleEn: 'Orders',
        titleBn: 'অর্ডারসমূহ',
        descriptionEn: 'Track website orders, payment status, courier dispatch, invoices, and returns.',
        descriptionBn: 'ওয়েবসাইট অর্ডার ট্র্যাকিং, পেমেন্ট, ডেলিভারি স্ট্যাটাস ও ইনভয়েস।',
        iconName: 'Receipt',
        routeName: 'website.orders',
        url: '/website/orders',
        componentName: 'OrdersView (Website Mode)',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Customers & Orders', 'Orders'],
        breadcrumbBn: ['ওয়েবসাইট', 'ক্রেতা ও অর্ডার', 'অর্ডারসমূহ'],
        keywords: ['website_orders', 'orders', 'online', 'checkout'],
      },
      {
        stableId: 'website.customers',
        id: 'website_customers',
        groupId: 'customers_orders',
        groupEn: 'Customers & Orders',
        groupBn: 'ক্রেতা ও অর্ডার',
        titleEn: 'Customers',
        titleBn: 'ক্রেতাবৃন্দ',
        descriptionEn: 'Registered storefront members, buyer history, tier points, and CRM records.',
        descriptionBn: 'রেজিস্টার্ড মেম্বার, অর্ডার হিস্টোরি, যোগাযোগ ও সিআরএম তথ্য।',
        iconName: 'Users',
        routeName: 'website.customers',
        url: '/website/customers',
        componentName: 'MarketingRouter + CrmMarketingView',
        permission: 'customers.manage',
        breadcrumbEn: ['Website', 'Customers & Orders', 'Customers'],
        breadcrumbBn: ['ওয়েবসাইট', 'ক্রেতা ও অর্ডার', 'ক্রেতাবৃন্দ'],
        keywords: ['website_customers', 'buyers', 'accounts', 'crm'],
      },
      {
        stableId: 'website.cart',
        id: 'website_cart_products',
        groupId: 'customers_orders',
        groupEn: 'Customers & Orders',
        groupBn: 'ক্রেতা ও অর্ডার',
        titleEn: 'Cart',
        titleBn: 'কার্ট',
        descriptionEn: 'Active & abandoned customer cart items, variants, cart values, and follow-up tools.',
        descriptionBn: 'সক্রিয় ও অসম্পূর্ণ কার্ট পণ্য, ভ্যারিয়েন্ট, মূল্য ও ফলো-আপ।',
        iconName: 'ShoppingCart',
        routeName: 'website.cart',
        url: '/website/cart',
        componentName: 'WebsiteWishlistCartsView (Cart & Wishlist)',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Customers & Orders', 'Cart'],
        breadcrumbBn: ['ওয়েবসাইট', 'ক্রেতা ও অর্ডার', 'কার্ট'],
        keywords: ['cart', 'wishlist', 'abandoned', 'guest', 'checkout'],
      },
      {
        stableId: 'website.feedback',
        id: 'website_customer_notes',
        groupId: 'customers_orders',
        groupEn: 'Customers & Orders',
        groupBn: 'ক্রেতা ও অর্ডার',
        titleEn: 'Feedback',
        titleBn: 'ফিডব্যাক ও নোট',
        descriptionEn: 'Storefront customer suggestions, complaints, sizing remarks, and resolution tracking.',
        descriptionBn: 'ক্রেতাদের মতামত, পরামর্শ, অভিযোগ ও স্ট্যাটাস সমাধান।',
        iconName: 'MessageSquare',
        routeName: 'website.feedback',
        url: '/website/feedback',
        componentName: 'MarketingRouter Feedback & Notes',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Customers & Orders', 'Feedback'],
        breadcrumbBn: ['ওয়েবসাইট', 'ক্রেতা ও অর্ডার', 'ফিডব্যাক ও নোট'],
        keywords: ['feedback', 'notes', 'complaints', 'suggestions'],
      },
      {
        stableId: 'website.messages',
        id: 'website_leads',
        groupId: 'customers_orders',
        groupEn: 'Customers & Orders',
        groupBn: 'ক্রেতা ও অর্ডার',
        titleEn: 'Messages',
        titleBn: 'মেসেজ ইনবক্স',
        descriptionEn: 'Contact form inquiries, support messages, and customer reply threads.',
        descriptionBn: 'ওয়েবসাইট ইনবক্স মেসেজ, সাপোর্ট জিজ্ঞাসা ও রিপ্লাই।',
        iconName: 'Mail',
        routeName: 'website.messages',
        url: '/website/messages',
        componentName: 'WebsiteSupportNotificationsSeoView + WebsiteLeadsView',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Customers & Orders', 'Messages'],
        breadcrumbBn: ['ওয়েবসাইট', 'ক্রেতা ও অর্ডার', 'মেসেজ ইনবক্স'],
        keywords: ['messages', 'leads', 'inquiries', 'support'],
      },
      {
        stableId: 'website.reviews',
        id: 'website_reviews',
        groupId: 'customers_orders',
        groupEn: 'Customers & Orders',
        groupBn: 'ক্রেতা ও অর্ডার',
        titleEn: 'Reviews',
        titleBn: 'রিভিউ',
        descriptionEn: 'Approve, hide, feature, and reply to verified Dress & Skincare product ratings.',
        descriptionBn: 'প্রোডাক্ট রেটিং, রিভিউ অনুমোদন, ফিচার ও অ্যাডমিন রিপ্লাই।',
        iconName: 'Star',
        routeName: 'website.reviews',
        url: '/website/reviews',
        componentName: 'MarketingRouter Reviews Moderation',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Customers & Orders', 'Reviews'],
        breadcrumbBn: ['ওয়েবসাইট', 'ক্রেতা ও অর্ডার', 'রিভিউ'],
        keywords: ['reviews', 'rating', 'moderation'],
      },
    ],
  },
  {
    groupId: 'store_catalog',
    groupRouteId: 'website_group_store_catalog',
    stableId: 'website.group.store_catalog',
    order: 3,
    titleEn: 'Store & Catalog',
    titleBn: 'স্টোর ও ক্যাটালগ',
    descriptionEn: 'Control published products, Dress & Skincare divisions, curated collections, and interactive Shop the Look hotspots.',
    descriptionBn: 'ওয়েবসাইট প্রোডাক্ট ডিসপ্লে, কালেকশন ও শপ দ্য লুক হটস্পট ম্যানেজমেন্ট।',
    iconName: 'Layers',
    defaultTargetPageId: 'website_group_store_catalog',
    items: [
      {
        stableId: 'website.catalog',
        id: 'website_catalogue',
        groupId: 'store_catalog',
        groupEn: 'Store & Catalog',
        groupBn: 'স্টোর ও ক্যাটালগ',
        titleEn: 'Catalog',
        titleBn: 'ক্যাটালগ',
        descriptionEn: 'Website product visibility, badges, collections, Dress & Skincare division controls.',
        descriptionBn: 'পণ্য প্রদর্শন, ব্যাজ, কালেকশন ও ড্রেস/স্কিনকেয়ার নিয়ন্ত্রণ।',
        iconName: 'Package',
        routeName: 'website.catalog',
        url: '/website/catalog',
        componentName: 'WebsiteCatalogCollectionsView',
        permission: 'products.manage',
        breadcrumbEn: ['Website', 'Store & Catalog', 'Catalog'],
        breadcrumbBn: ['ওয়েবসাইট', 'স্টোর ও ক্যাটালগ', 'ক্যাটালগ'],
        keywords: ['catalogue', 'catalog', 'dress', 'skincare', 'collections', 'stock'],
      },
      {
        stableId: 'website.shop_the_look',
        id: 'website_shop_the_look',
        groupId: 'store_catalog',
        groupEn: 'Store & Catalog',
        groupBn: 'স্টোর ও ক্যাটালগ',
        titleEn: 'Shop the Look',
        titleBn: 'শপ দ্য লুক',
        descriptionEn: 'Curate lookbook slides, interactive product hotspot pins, and bundle pairing.',
        descriptionBn: 'লুকবুক স্লাইড, হটস্পট পিন ও ম্যাচিং আউটফিট লিংক।',
        iconName: 'Sparkles',
        routeName: 'website.shop_the_look',
        url: '/website/shop-the-look',
        componentName: 'WebsiteShopTheLookView',
        permission: 'edit_product_page_design',
        breadcrumbEn: ['Website', 'Store & Catalog', 'Shop the Look'],
        breadcrumbBn: ['ওয়েবসাইট', 'স্টোর ও ক্যাটালগ', 'শপ দ্য লুক'],
        keywords: ['lookbook', 'shop the look', 'bundle', 'carousel'],
      },
    ],
  },
  {
    groupId: 'offers_promotions',
    groupRouteId: 'website_group_offers_promotions',
    stableId: 'website.group.offers_promotions',
    order: 4,
    titleEn: 'Offers & Promotions',
    titleBn: 'অফার ও প্রমোশন',
    descriptionEn: 'Run website promo coupons, campaign discounts, VIP membership tiers, loyalty points, and referral commissions.',
    descriptionBn: 'কুপন কোড, ক্যাম্পেইন অফার, মেম্বারশিপ পয়েন্ট ও অ্যাফিলিয়েট প্রোগ্রাম।',
    iconName: 'TicketPercent',
    defaultTargetPageId: 'website_group_offers_promotions',
    items: [
      {
        stableId: 'website.coupons',
        id: 'website_offers',
        groupId: 'offers_promotions',
        groupEn: 'Offers & Promotions',
        groupBn: 'অফার ও প্রমোশন',
        titleEn: 'Coupons',
        titleBn: 'কুপন ও অফার',
        descriptionEn: 'Promo codes, campaign rules, percentage/fixed discounts, and usage limits.',
        descriptionBn: 'প্রমো কোড, ক্যাম্পেইন ডিসকাউন্ট, মেয়াদ ও ব্যবহার সীমা।',
        iconName: 'Ticket',
        routeName: 'website.coupons',
        url: '/website/coupons',
        componentName: 'WebsiteOffersCouponsView',
        permission: 'manage_website_pages',
        breadcrumbEn: ['Website', 'Offers & Promotions', 'Coupons'],
        breadcrumbBn: ['ওয়েবসাইট', 'অফার ও প্রমোশন', 'কুপন ও অফার'],
        keywords: ['offers', 'campaigns', 'coupons', 'discounts', 'bogo'],
      },
      {
        stableId: 'website.loyalty',
        id: 'website_membership',
        groupId: 'offers_promotions',
        groupEn: 'Offers & Promotions',
        groupBn: 'অফার ও প্রমোশন',
        titleEn: 'Loyalty & Points',
        titleBn: 'লয়্যালটি ও পয়েন্ট',
        descriptionEn: 'Membership tiers, reward point earn/redeem rules, and VIP customer perks.',
        descriptionBn: 'মেম্বারশিপ টিয়ার, পয়েন্ট অর্জন ও রিডিম নিয়মাবলী।',
        iconName: 'Award',
        routeName: 'website.loyalty',
        url: '/website/loyalty',
        componentName: 'WebsiteMembershipLoyaltyView',
        permission: 'manage_website_pages',
        breadcrumbEn: ['Website', 'Offers & Promotions', 'Loyalty & Points'],
        breadcrumbBn: ['ওয়েবসাইট', 'অফার ও প্রমোশন', 'লয়্যালটি ও পয়েন্ট'],
        keywords: ['membership', 'tiers', 'vip', 'loyalty', 'points'],
      },
      {
        stableId: 'website.affiliates',
        id: 'website_affiliates',
        groupId: 'offers_promotions',
        groupEn: 'Offers & Promotions',
        groupBn: 'অফার ও প্রমোশন',
        titleEn: 'Affiliates',
        titleBn: 'অ্যাফিলিয়েট',
        descriptionEn: 'Share & Earn referral rates, commission tracking, and partner payouts.',
        descriptionBn: 'রেফারেল কমিশন হার, অ্যাফিলিয়েট হিসাব ও পে-আউট।',
        iconName: 'Share2',
        routeName: 'website.affiliates',
        url: '/website/affiliates',
        componentName: 'WebsiteAffiliateManagerView',
        permission: 'manage_website_pages',
        breadcrumbEn: ['Website', 'Offers & Promotions', 'Affiliates'],
        breadcrumbBn: ['ওয়েবসাইট', 'অফার ও প্রমোশন', 'অ্যাফিলিয়েট'],
        keywords: ['affiliate', 'commission', 'payout', 'referral'],
      },
    ],
  },
  {
    groupId: 'website_editor',
    groupRouteId: 'website_group_website_editor',
    stableId: 'website.group.website_editor',
    order: 5,
    titleEn: 'Website Editor',
    titleBn: 'ওয়েবসাইট এডিটর',
    descriptionEn: 'Customize storefront branding, homepage banners, media gallery, CMS pages, SEO metadata, pixels, and domain settings.',
    descriptionBn: 'লোগো ও ব্র্যান্ডিং, ব্যানার, মিডিয়া, কন্টেন্ট পেজ, এসইও, পিক্সেল ও সেটিংস।',
    iconName: 'PencilRuler',
    defaultTargetPageId: 'website_group_website_editor',
    items: [
      {
        stableId: 'website.editor.branding',
        id: 'website_header',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'Branding',
        titleBn: 'ব্র্যান্ডিং ও হেডার',
        descriptionEn: 'Website header, brand logo, announcement strip, navigation links, and footer.',
        descriptionBn: 'ওয়েবসাইট লোগো, হেডার, মেনু ও ফুটার কাস্টমাইজেশন।',
        iconName: 'Palette',
        routeName: 'website.editor.branding',
        url: '/website/editor/branding',
        componentName: 'WebsiteCmsFullView (Header & Branding)',
        permission: 'edit_homepage',
        breadcrumbEn: ['Website', 'Website Editor', 'Branding'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'ব্র্যান্ডিং ও হেডার'],
        keywords: ['header', 'logo', 'navigation', 'branding'],
      },
      {
        stableId: 'website.editor.banners',
        id: 'banners_sliders',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'Banners',
        titleBn: 'ব্যানার ও স্লাইডার',
        descriptionEn: 'Hero campaigns, promotional slider schedules, and homepage offer banners.',
        descriptionBn: 'হিরো ব্যানার, স্লাইডার ছবি, লিংক ও সময়সূচি।',
        iconName: 'Images',
        routeName: 'website.editor.banners',
        url: '/website/editor/banners',
        componentName: 'WebsiteCmsFullView (Banners)',
        permission: 'edit_homepage',
        breadcrumbEn: ['Website', 'Website Editor', 'Banners'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'ব্যানার ও স্লাইডার'],
        keywords: ['hero', 'banners', 'sliders', 'promotions'],
      },
      {
        stableId: 'website.editor.media',
        id: 'media_library',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'Media Gallery',
        titleBn: 'মিডিয়া গ্যালারি',
        descriptionEn: 'Upload, organize, and reuse storefront images across products and banners.',
        descriptionBn: 'ছবি ও মিডিয়া ফাইল আপলোড ও ব্যবস্থাপনা।',
        iconName: 'Folder',
        routeName: 'website.editor.media',
        url: '/website/editor/media',
        componentName: 'MediaLibraryView',
        permission: 'upload_media',
        breadcrumbEn: ['Website', 'Website Editor', 'Media Gallery'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'মিডিয়া গ্যালারি'],
        keywords: ['media', 'images', 'gallery'],
      },
      {
        stableId: 'website.editor.pages',
        id: 'website_content',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'Content Pages',
        titleBn: 'কন্টেন্ট পেজ',
        descriptionEn: 'Create and publish About, FAQ, Privacy Policy, and custom storefront pages.',
        descriptionBn: 'অ্যাবাউট, এফএকিউ, পলিসি ও কাস্টম পেজ তৈরি ও প্রকাশ।',
        iconName: 'FileText',
        routeName: 'website.editor.pages',
        url: '/website/editor/pages',
        componentName: 'WebsiteCmsFullView (Pages & Policies)',
        permission: 'manage_website_pages',
        breadcrumbEn: ['Website', 'Website Editor', 'Content Pages'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'কন্টেন্ট পেজ'],
        keywords: ['about', 'faq', 'pages', 'policies', 'content'],
      },
      {
        stableId: 'website.editor.seo',
        id: 'website_seo_search',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'SEO',
        titleBn: 'এসইও',
        descriptionEn: 'Product meta titles, search keywords, live search logs, and SEO optimization.',
        descriptionBn: 'মেটা টাইটেল, বিবরণ, সার্চ কীওয়ার্ড ও সার্চ অ্যানালিটিক্স।',
        iconName: 'Search',
        routeName: 'website.editor.seo',
        url: '/website/editor/seo',
        componentName: 'WebsiteSupportNotificationsSeoView (SEO Mode)',
        permission: 'manage_seo',
        breadcrumbEn: ['Website', 'Website Editor', 'SEO'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'এসইও'],
        keywords: ['seo', 'search', 'keywords', 'robots', 'sitemap'],
      },
      {
        stableId: 'website.editor.analytics',
        id: 'analytics_tracking',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'Tracking & Analytics',
        titleBn: 'ট্র্যাকিং ও অ্যানালিটিক্স',
        descriptionEn: 'Meta Pixel, Conversion API, Google Analytics 4, and TikTok tracking scripts.',
        descriptionBn: 'মেটা পিক্সেল, সিএপিআই, জিএ৪ এবং ট্র্যাকিং স্ক্রিপ্ট।',
        iconName: 'ChartNoAxesCombined',
        routeName: 'website.editor.analytics',
        url: '/website/editor/analytics',
        componentName: 'StorefrontChannelsView (Pixels)',
        permission: 'manage_seo',
        breadcrumbEn: ['Website', 'Website Editor', 'Tracking & Analytics'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'ট্র্যাকিং ও অ্যানালিটিক্স'],
        keywords: ['pixel', 'capi', 'ga4', 'tiktok', 'tracking'],
      },
      {
        stableId: 'website.editor.settings',
        id: 'website_settings',
        groupId: 'website_editor',
        groupEn: 'Website Editor',
        groupBn: 'ওয়েবসাইট এডিটর',
        titleEn: 'Website Settings',
        titleBn: 'ওয়েবসাইট সেটিংস',
        descriptionEn: 'Storefront online status, custom domain bindings, SSL verification, and toggles.',
        descriptionBn: 'ডোমেইন সংযোগ, স্টোরফ্রন্ট স্ট্যাটাস ও সাধারণ সেটিংস।',
        iconName: 'Settings',
        routeName: 'website.editor.settings',
        url: '/website/editor/settings',
        componentName: 'MarketingRouter Website Settings',
        permission: 'manage_website_pages',
        breadcrumbEn: ['Website', 'Website Editor', 'Website Settings'],
        breadcrumbBn: ['ওয়েবসাইট', 'ওয়েবসাইট এডিটর', 'ওয়েবসাইট সেটিংস'],
        keywords: ['domain', 'ssl', 'website_settings', 'settings'],
      },
    ],
  },
  {
    groupId: 'communication_services',
    groupRouteId: 'website_group_communication_services',
    stableId: 'website.group.communication_services',
    order: 6,
    titleEn: 'Communication & Services',
    titleBn: 'কমিউনিকেশন ও সার্ভিস',
    descriptionEn: 'Manage email subscribers, customer notification preferences, and online payment & delivery zone rules.',
    descriptionBn: 'নিউজলেটার সাবস্ক্রাইবার, ক্রেতা নোটিফিকেশন এবং পেমেন্ট ও ডেলিভারি সেটিংস।',
    iconName: 'MessagesSquare',
    defaultTargetPageId: 'website_group_communication_services',
    items: [
      {
        stableId: 'website.subscribers',
        id: 'website_newsletter',
        groupId: 'communication_services',
        groupEn: 'Communication & Services',
        groupBn: 'কমিউনিকেশন ও সার্ভিস',
        titleEn: 'Subscribers',
        titleBn: 'সাবস্ক্রাইবার',
        descriptionEn: 'Website footer & landing newsletter subscriber directory and export.',
        descriptionBn: 'নিউজলেটার সাবস্ক্রাইবার তালিকা ও পরিচালনা।',
        iconName: 'Mail',
        routeName: 'website.subscribers',
        url: '/website/subscribers',
        componentName: 'MarketingRouter Newsletter Subscribers',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Communication & Services', 'Subscribers'],
        breadcrumbBn: ['ওয়েবসাইট', 'কমিউনিকেশন ও সার্ভিস', 'সাবস্ক্রাইবার'],
        keywords: ['newsletter', 'subscribers', 'email'],
      },
      {
        stableId: 'website.notifications',
        id: 'website_notifications',
        groupId: 'communication_services',
        groupEn: 'Communication & Services',
        groupBn: 'কমিউনিকেশন ও সার্ভিস',
        titleEn: 'Notifications',
        titleBn: 'নোটিফিকেশন',
        descriptionEn: 'Order, restock, wishlist, and campaign notifications across SMS, Email, and WhatsApp.',
        descriptionBn: 'অর্ডার, রিস্টক, উইশলিস্ট ও ক্যাম্পেইন অ্যালার্ট এবং ডেলিভারি লগ।',
        iconName: 'Bell',
        routeName: 'website.notifications',
        url: '/website/notifications',
        componentName: 'WebsiteSupportNotificationsSeoView (Notifications Mode)',
        permission: 'view_website',
        breadcrumbEn: ['Website', 'Communication & Services', 'Notifications'],
        breadcrumbBn: ['ওয়েবসাইট', 'কমিউনিকেশন ও সার্ভিস', 'নোটিফিকেশন'],
        keywords: ['notifications', 'whatsapp', 'sms', 'email', 'consent'],
      },
      {
        stableId: 'website.payment_delivery',
        id: 'website_payments_delivery',
        groupId: 'communication_services',
        groupEn: 'Communication & Services',
        groupBn: 'কমিউনিকেশন ও সার্ভিস',
        titleEn: 'Payment & Delivery',
        titleBn: 'পেমেন্ট ও ডেলিভারি',
        descriptionEn: 'Checkout COD, bKash/Nagad/Bank verification, MFS accounts, and delivery zone fees.',
        descriptionBn: 'সিওডি, ব্যাংক/বিকাশ/নগদ ভেরিফিকেশন ও ডেলিভারি চার্জ নিয়ম।',
        iconName: 'Wallet',
        routeName: 'website.payment_delivery',
        url: '/website/payment-delivery',
        componentName: 'WebsitePaymentsDeliveryView',
        permission: 'payments.manage',
        breadcrumbEn: ['Website', 'Communication & Services', 'Payment & Delivery'],
        breadcrumbBn: ['ওয়েবসাইট', 'কমিউনিকেশন ও সার্ভিস', 'পেমেন্ট ও ডেলিভারি'],
        keywords: ['bank transfer', 'bkash', 'nagad', 'delivery', 'shipping', 'cod'],
      },
    ],
  },
];

export const WEBSITE_MENU_PAGES: WebsiteNavItem[] = WEBSITE_GROUPS.flatMap((g) => g.items);

/** Excluded from Website sidebar menu per navigation specification (Subscribers, Notifications, Payment & Delivery). */
export const WEBSITE_EXCLUDED_SIDEBAR_IDS = [
  'website_newsletter',
  'website_notifications',
  'website_payments_delivery',
] as const;

export const WEBSITE_SIDEBAR_FLAT_ITEMS: WebsiteNavItem[] = WEBSITE_GROUPS.filter(
  (g) => g.groupId !== 'website_editor' && g.groupId !== 'communication_services'
).flatMap((g) => g.items);

export const WEBSITE_EDITOR_GROUP: WebsiteGroupDefinition | undefined = WEBSITE_GROUPS.find(
  (g) => g.groupId === 'website_editor'
);

export const WEBSITE_SIDEBAR_MENU_PAGES: WebsiteNavItem[] = [
  ...WEBSITE_SIDEBAR_FLAT_ITEMS,
  ...(WEBSITE_EDITOR_GROUP?.items || []),
];

export const WEBSITE_GROUP_ROUTE_IDS: WebsiteGroupRouteId[] = WEBSITE_GROUPS.map((g) => g.groupRouteId);

export const WEBSITE_STABLE_ROUTE_ALIASES: Record<string, string> = {
  // Stable dot-notation IDs mapped safely to existing canonical IDs
  'website.overview': 'website_overview',
  'website.orders': 'website_orders',
  'website.customers': 'website_customers',
  'website.cart': 'website_cart_products',
  'website.wishlist': 'website_cart_products',
  'website.feedback': 'website_customer_notes',
  'website.messages': 'website_leads',
  'website.reviews': 'website_reviews',
  'website.catalog': 'website_catalogue',
  'website.shop_the_look': 'website_shop_the_look',
  'website.coupons': 'website_offers',
  'website.loyalty': 'website_membership',
  'website.affiliates': 'website_affiliates',
  'website.editor.branding': 'website_header',
  'website.editor.banners': 'banners_sliders',
  'website.editor.media': 'media_library',
  'website.editor.pages': 'website_content',
  'website.editor.seo': 'website_seo_search',
  'website.editor.analytics': 'analytics_tracking',
  'website.editor.settings': 'website_settings',
  'website.subscribers': 'website_newsletter',
  'website.notifications': 'website_notifications',
  'website.payment_delivery': 'website_payments_delivery',
  // Group stable aliases
  'website.group.overview': 'website_group_overview',
  'website.group.customers_orders': 'website_group_customers_orders',
  'website.group.store_catalog': 'website_group_store_catalog',
  'website.group.offers_promotions': 'website_group_offers_promotions',
  'website.group.website_editor': 'website_group_website_editor',
  'website.group.communication_services': 'website_group_communication_services',
};

/** Legacy CMS sub-routes mapped cleanly to their parent Website Group so Sidebar & Breadcrumbs stay synced */
const LEGACY_WEBSITE_GROUP_MAP: Record<string, WebsiteGroupId> = {
  website_domains: 'website_editor',
  homepage_management: 'website_editor',
  website_navigation: 'website_editor',
  website_policies: 'website_editor',
  category_page_design: 'store_catalog',
  product_page_design: 'store_catalog',
  checkout_design: 'communication_services',
  website_footer: 'website_editor',
  seo_management: 'website_editor',
  site_assets: 'website_editor',
  website_preview: 'overview',
  publishing_history: 'website_editor',
  website_pages: 'website_editor',
  website_catalogue_mkt: 'store_catalog',
  customer_reviews_mkt: 'customers_orders',
  websiteLeads: 'customers_orders',
  website_registered_customers: 'customers_orders',
  website_wishlist: 'customers_orders',
  abandoned_carts: 'customers_orders',
  pixels: 'website_editor',
  image_manager: 'website_editor',
  imageManager: 'website_editor',
  websites: 'overview',
  theme: 'overview',
};

export function isWebsiteGroupRoute(pageId: string): pageId is WebsiteGroupRouteId {
  return (WEBSITE_GROUP_ROUTE_IDS as string[]).includes(pageId);
}

export function getWebsiteGroupById(groupId: WebsiteGroupId): WebsiteGroupDefinition | undefined {
  return WEBSITE_GROUPS.find((g) => g.groupId === groupId);
}

export function getWebsiteGroupForPage(pageId: string): WebsiteGroupDefinition | undefined {
  const byRoute = WEBSITE_GROUPS.find((g) => g.groupRouteId === pageId || g.stableId === pageId);
  if (byRoute) return byRoute;

  const aliased = WEBSITE_STABLE_ROUTE_ALIASES[pageId] || pageId;
  const byItem = WEBSITE_GROUPS.find((g) =>
    g.items.some((item) => item.id === aliased || item.id === pageId || item.stableId === pageId)
  );
  if (byItem) return byItem;

  const legacyGroupId = LEGACY_WEBSITE_GROUP_MAP[pageId] || LEGACY_WEBSITE_GROUP_MAP[aliased];
  if (legacyGroupId) {
    return getWebsiteGroupById(legacyGroupId);
  }
  return undefined;
}

export function getWebsiteNavItem(pageId: string): WebsiteNavItem | undefined {
  const aliased = WEBSITE_STABLE_ROUTE_ALIASES[pageId] || pageId;
  return WEBSITE_MENU_PAGES.find((item) => item.id === aliased || item.id === pageId || item.stableId === pageId);
}
