export type Language = 'bn' | 'en';

export const STANDARD_SIZES = ['36', '38', '40', '42', '44', '46', '48'] as const;
export const MAX_SIZES = ['50', '52', '54', '56'] as const;
export const ALL_SIZES = ['36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56'] as const;
export type BoutiqueSize = typeof ALL_SIZES[number] | 'Free Size' | string;

export const BD_MOBILE_BANKING = ['bKash', 'Nagad', 'Rocket', 'Upay', 'Cellfin', 'Tap'] as const;
export const BD_BANKS = [
  'City Bank',
  'BRAC Bank',
  'Dutch-Bangla Bank (Nexus)',
  'Eastern Bank (EBL)',
  'Islami Bank',
  'Standard Chartered (SCB)',
  'Mutual Trust Bank (MTB)',
  'Prime Bank',
  'Pubali Bank',
  'Dhaka Bank',
] as const;

export const DISCOUNT_PERCENTAGES = [2, 5, 7, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80] as const;

export interface CourierFraudReport {
  phone: string;
  customerName?: string;
  totalParcels: number;
  delivered: number;
  cancelled: number;
  deliveryRate: number;
  courierBreakdown: {
    steadfast: { delivered: number; cancelled: number };
    pathao: { delivered: number; cancelled: number };
    redx: { delivered: number; cancelled: number };
    paperfly: { delivered: number; cancelled: number };
    ecourier: { delivered: number; cancelled: number };
  };
  riskLevel: 'Safe' | 'Moderate' | 'High';
  recommendation: string;
  notes: string[];
}

export type PageId =
  // Core
  | 'dashboard'
  | 'orders'
  | 'manualOrder'
  | 'pos'
  | 'preorders'
  | 'returns'
  | 'exchange'
  // Catalog & Inventory
  | 'products'
  | 'collections'
  | 'variants'
  | 'bundles'
  | 'stockAudit'
  | 'priceHistory'
  | 'imageManager'
  // Logistics & Suppliers
  | 'couriers'
  | 'codSettlement'
  | 'suppliers'
  | 'warehouses'
  | 'delivery'
  // Finance & Accounts
  | 'reports'
  | 'accounting'
  | 'reportsAccounting'
  | 'expenses'
  | 'reconciliation'
  // Customer & Marketing
  | 'crm'
  | 'websiteLeads'
  | 'coupons'
  | 'flashSales'
  | 'giftCards'
  | 'loyalty'
  | 'affiliates'
  | 'marketing'
  | 'tickets'
  // Storefront & Channels
  | 'merchants'
  | 'websites'
  | 'landings'
  | 'pixels'
  | 'theme'
  // Security & System
  | 'staff'
  | 'approvals'
  | 'auditLogs'
  | 'loginAudit'
  | 'apiWebhooks'
  | 'healthMonitor'
  | 'documents'
  | 'privacy'
  | 'settings';

export interface StoreBrandColors {
  primaryAccent: string;
  surfaceBg: string;
  sidebarBg: string;
  headerBg: string;
  isLight: boolean;
}

export interface Store {
  id: string;
  name: string;
  code: string;
  type: 'Showroom' | 'Online Boutique' | 'FB Page Store' | 'Warehouse Outlet';
  phone?: string;
  address?: string;
  currency: string;
  isDefault?: boolean;
  bannerText?: string;
  brandColors?: StoreBrandColors;
  createdAt?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'RTS'
  | 'Shipped'
  | 'Delivered'
  | 'Pending Return'
  | 'Returned'
  | 'Partial'
  | 'Cancelled'
  | 'Pending Cancel'
  | 'Preorder'
  | 'Lost'
  // Website & historical statuses retained for compatibility
  | 'Processing'
  | 'Hold'
  | 'Failed Delivery'
  | 'Cancelled Delivery'
  | 'Exchange'
  | 'RTS — Ready To Ship'
  | 'CPT'
  | 'Delivery To Pending'
  | 'Return'
  | 'Return RCL'
  | 'Delivery Cancel'
  | 'Lost Courier Booking'
  | 'Delivery Fail'
  | 'On Hold'
  | 'Exchange Request'
  | 'Out For Delivery'
  | 'Confirmed'
  | 'Ready to Ship'
  | 'Courier Booked'
  | 'Picked Up'
  | 'Out for Delivery'
  | 'Delivery Failed'
  | 'Return Request'
  | 'Exchanged'
  | 'Partial Delivery'
  | 'Incomplete'
  | 'Good but No Response'
  | 'Good But No Response'
  | 'No Response'
  | 'Advance Payment'
  | 'Approved'
  | 'Approved Cancel';

export const WEBSITE_ORDER_STATUSES: OrderStatus[] = [
  'Processing',
  'Incomplete',
  'Good But No Response',
  'No Response',
  'Advance Payment',
  'On Hold',
  'Approved Cancel',
];

export const OFFICIAL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'RTS',
  'Shipped',
  'Delivered',
  'Pending Return',
  'Returned',
  'Partial',
  'Cancelled',
  'Pending Cancel',
  'Preorder',
  'Lost',
];

export const ORDER_PIPELINE_ROW_1 = [
  'All',
  'Pending',
  'RTS',
  'Shipped',
  'Delivered',
  'Pending Return',
] as const;

export const ORDER_PIPELINE_ROW_2 = [
  'Returned',
  'Partial',
  'Cancelled',
  'Pending Cancel',
  'Preorder',
  'Lost',
] as const;

export type DeliveryMethod = 'Courier' | 'Home Delivery' | 'Pickup';
export type PaymentMethod = 'Cash on Delivery' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank Transfer' | 'Paid';
export type OrderSource = 'Website' | 'Facebook' | 'Instagram' | 'WhatsApp' | 'Phone' | 'Manual' | 'Showroom POS';
export type DeliveryArea = 'dhaka' | 'sub_dhaka' | 'outside' | 'custom';

export const PLUS_SIZES = ['50', '52', '54', '56', 'Plus Size'] as const;
export const PLUS_SIZE_SURCHARGE = 150;
export const isPlusSize = (size?: string): boolean => {
  if (!size) return false;
  const s = String(size).trim();
  return PLUS_SIZES.includes(s as any) || (parseInt(s, 10) >= 50 && !isNaN(parseInt(s, 10)));
};

export const OFFICIAL_CATEGORIES = [
  "Women's Clothing",
  "Girls' Clothing",
  'Jewellery',
  'Skincare',
  'Makeup & Beauty',
  'Hair & Personal Care',
  'Bags & Accessories',
  'Footwear',
] as const;

export type ProductCategory = typeof OFFICIAL_CATEGORIES[number] | string;

export interface MerchantDocument {
  id: number;
  title: string;
  type: 'Trade License' | 'NID/Passport' | 'Bank Cheque' | 'TIN/BIN' | 'Domain SSL' | 'Other';
  date: string;
  fileSize?: string;
}

export interface Merchant {
  id: number;
  name: string;
  owner: string;
  phone: string;
  email: string;
  status: 'Active' | 'Inactive';
  address?: string;
  isVerified?: boolean;
  verificationCode?: string;
  verificationChannel?: 'SMS' | 'Email' | 'Both';
  documents?: MerchantDocument[];
}

export interface Website {
  id: number;
  name: string;
  url: string;
  merchantId: number | null;
  status: 'Active' | 'Draft' | 'Inactive';
  isVerified?: boolean;
  verificationCode?: string;
  documents?: MerchantDocument[];
}

export type SidebarMode = 'auto-hide' | 'always-expanded' | 'click-to-pin' | 'compact';

export type ContentPublishStatus =
  | 'Draft'
  | 'In Review'
  | 'Scheduled'
  | 'Published'
  | 'Unpublished'
  | 'Archived'
  | 'Active'
  | 'Inactive';

export interface LandingAuditEntry {
  id: string;
  timestamp: string;
  user: string;
  role?: string;
  action: string;
  details: string;
}

export interface LandingCampaignLink {
  campaignId?: string;
  campaignName?: string;
  campaignSource?: string;
  campaignMedium?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  promoCode?: string;
}

export interface LandingAbTestConfig {
  id: string;
  enabled: boolean;
  status: 'Draft' | 'Running' | 'Paused' | 'Completed';
  trafficSplitPercent: number; // % of traffic routed to Variant B (0-90)
  variantBName?: string;
  variantBTitle?: string;
  variantBBlocks?: any[];
  startDate?: string;
  endDate?: string;
  winner?: 'A' | 'B' | null;
  minimumViewsThreshold?: number;
  minimumConversionsThreshold?: number;
  createdAt?: string;
  stoppedAt?: string;
  history?: {
    id: string;
    timestamp: string;
    action: string;
    user: string;
    note?: string;
  }[];
}

export interface LandingPage {
  id: number;
  name: string;
  slug: string;
  merchantId: number | null;
  offer: string;
  status: ContentPublishStatus;
  isVerified?: boolean;
  verificationCode?: string;
  documents?: MerchantDocument[];
  // Extended Landing Page Builder & CMS fields
  pageTitle?: string;
  description?: string;
  pageCategory?:
    | 'General / Brand'
    | 'Dress'
    | 'Skincare'
    | 'Beauty Parlour'
    | 'Campaign'
    | 'Offers'
    | 'Product Collection'
    | 'Product Promotion'
    | 'Service Booking'
    | 'Lead Generation'
    | 'Seasonal / Festival'
    | 'Coming Soon';
  websiteSection?: 'Dress' | 'Skincare' | 'Beauty Parlour' | 'General';
  renderMode?: 'builder' | 'imported_code';
  draftPreviewToken?: string;
  templateId?: string;
  templateName?: string;
  thumbnail?: string;
  campaign?: string;
  pageType?: 'Single Product' | 'Collection' | 'Campaign' | 'Lead Generation' | 'Custom';
  language?: 'bn' | 'en';
  layoutPreset?: 'full-width' | 'boxed';
  mobileSpacing?: 'compact' | 'comfortable' | 'spacious';
  contentAlignment?: 'left' | 'center' | 'right';
  backgroundStyle?: string;
  productIds?: number[];
  collectionIds?: string[];
  categoryIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  ogImage?: string;
  seoSchemaJson?: string;
  robotsIndex?: 'index,follow' | 'noindex,nofollow';
  visibility?: 'public' | 'unlisted' | 'private';
  showHeader?: boolean;
  showFooter?: boolean;
  customPixelId?: string;
  conversionEvent?: string;
  scheduledAt?: string;
  expiryAt?: string;
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
  lastPublishedAt?: string;
  archivedAt?: string;
  deletedAt?: string;
  version?: number;
  campaignLink?: LandingCampaignLink;
  abTest?: LandingAbTestConfig;
  whatsappCta?: {
    enabled: boolean;
    phoneNumber: string;
    buttonLabel: string;
    prefillMessage: string;
  };
  importedCode?: {
    fullHtml?: string;
    html: string;
    css: string;
    js: string;
    assets?: {
      id: string;
      originalRef: string;
      mappedUrl: string;
      assetType: 'image' | 'stylesheet' | 'script' | 'font' | 'other';
      status: 'Ready' | 'Mapped' | 'Blocked' | 'Missing';
      note?: string;
    }[];
    dependencies?: {
      ref: string;
      kind: 'font' | 'stylesheet' | 'script' | 'image' | 'api';
      status: 'Available' | 'Missing' | 'Blocked' | 'External';
      note: string;
    }[];
    missingAssetsReport?: string[];
    securityWarnings?: string[];
    updatedAt?: string;
    updatedBy?: string;
  };
  versionHistory?: {
    id: string;
    versionNumber: number;
    savedAt: string;
    savedBy: string;
    note?: string;
    status: string;
    blocks?: any[];
    importedCode?: LandingPage['importedCode'];
  }[];
  reducedMotion?: boolean;
  lazyLoadImages?: boolean;
  auditTrail?: LandingAuditEntry[];
  autosaveDraft?: {
    title?: string;
    slug?: string;
    seoTitle?: string;
    seoDescription?: string;
    blocks?: any[];
    savedAt?: string;
  };
  views?: number;
  leadsCount?: number;
  ordersCount?: number;
  revenue?: number;
  blocks?: any[];
}

export type LandingFormType =
  | 'Contact Form'
  | 'Newsletter Form'
  | 'Customer Registration'
  | 'Product Inquiry'
  | 'Preorder Form'
  | 'Beauty Appointment Form'
  | 'Campaign Form'
  | 'Custom Form';

export type LandingFormFieldType =
  | 'text'
  | 'phone'
  | 'email'
  | 'dropdown'
  | 'checkbox'
  | 'radio'
  | 'textarea';

export interface LandingFormField {
  id: string;
  name: string;
  label: string;
  type: LandingFormFieldType;
  placeholder?: string;
  required: boolean;
  validationRegex?: string;
  validationHint?: string;
  options?: string[];
}

export interface LandingFormDefinition {
  id: string;
  name: string;
  formType: LandingFormType;
  websiteSection: 'Dress' | 'Skincare' | 'Beauty Parlour' | 'General';
  linkedLandingPageIds: number[];
  fields: LandingFormField[];
  consentEnabled: boolean;
  consentText: string;
  consentRequired: boolean;
  successMessage: string;
  redirectUrl?: string;
  spamProtection: {
    honeypotEnabled: boolean;
    rateLimitSeconds: number;
    blockDisposableEmails: boolean;
  };
  status: 'Active' | 'Draft' | 'Inactive';
  submissionsCount: number;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type LandingLeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Converted' | 'Rejected';

export interface LandingLeadSubmission {
  id: string;
  formId: string;
  formName: string;
  landingPageId?: number;
  sourcePageTitle: string;
  sourceSlug?: string;
  websiteSection: 'Dress' | 'Skincare' | 'Beauty Parlour' | 'General';
  name: string;
  phone: string;
  email?: string;
  status: LandingLeadStatus;
  assignedStaffId?: number;
  assignedStaffName?: string;
  matchedCrmCustomerId?: number | string;
  matchedBy?: 'phone' | 'email' | 'created_new';
  payload: Record<string, any>;
  consentAccepted: boolean;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LandingLeadSettings {
  assignmentMode: 'manual' | 'round_robin' | 'section_owner';
  defaultStaffId?: number;
  sectionAssignees: Record<'Dress' | 'Skincare' | 'Beauty Parlour' | 'General', number | undefined>;
  notifyOnNewLead: boolean;
  notifyChannels: {
    inApp: boolean;
    email: boolean;
    whatsapp: boolean;
  };
  duplicateDetection: {
    enabled: boolean;
    primaryKey: 'phone_then_email';
    mergeBehavior: 'link_existing_crm' | 'flag_duplicate';
  };
  retentionDays: number;
  consentRequiredByDefault: boolean;
  consentDefaultText: string;
  autoAddToCrm?: boolean;
  spamProtectionEnabled?: boolean;
  honeypotEnabled?: boolean;
  defaultSuccessMessage?: string;
  defaultRedirectUrl?: string;
}

export type AbTestableElement =
  | 'Headline'
  | 'Hero Image'
  | 'Banner'
  | 'CTA Button'
  | 'Colors'
  | 'Product Arrangement'
  | 'Offers'
  | 'Forms'
  | 'Page Layout';

export interface LandingAbExperiment {
  id: string;
  name: string;
  landingPageId: number;
  landingPageName: string;
  landingPageSlug: string;
  websiteSection: 'Dress' | 'Skincare' | 'Beauty Parlour' | 'General';
  testableElement: AbTestableElement;
  versionALabel: string;
  versionBLabel: string;
  versionASummary?: string;
  versionBSummary?: string;
  variantBBlocks?: any[];
  trafficSplitPercent: number;
  startDate: string;
  endDate?: string;
  targetAudience: 'All Visitors' | 'New Visitors' | 'Mobile Users' | 'Desktop Users' | 'Campaign Traffic';
  conversionGoal: 'Order Completed' | 'Form Submission' | 'Booking Completed' | 'CTA Click';
  status: 'Draft' | 'Running' | 'Paused' | 'Completed';
  winner?: 'A' | 'B' | null;
  winnerApplied?: boolean;
  metrics: {
    A: { visitors: number; clicks: number; formSubmissions: number; orders: number; bookings: number };
    B: { visitors: number; clicks: number; formSubmissions: number; orders: number; bookings: number };
  };
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LandingRedirectRule {
  id: string;
  fromSlug: string;
  toSlug: string;
  targetPageId?: number;
  statusCode: 301 | 302;
  isActive: boolean;
  hits?: number;
  createdBy?: string;
  createdAt: string;
}

export interface LandingImportRecord {
  id: string;
  fileName: string;
  importType: 'HTML' | 'ZIP' | 'JSON' | 'Existing Page' | 'Template';
  importedBy: string;
  importDate: string;
  totalAssets: number;
  successfulAssets: number;
  failedAssets: number;
  status: 'Success' | 'With Warnings' | 'Failed';
  targetPageId?: number;
  targetSlug?: string;
  warnings?: string[];
  errorDetails?: string[];
}

export interface LandingAnalyticsEvent {
  id: string;
  landingPageId: number;
  slug: string;
  visitorId: string;
  sessionId: string;
  eventType:
    | 'view'
    | 'product_click'
    | 'add_to_cart'
    | 'buy_now'
    | 'checkout_start'
    | 'purchase'
    | 'form_submit'
    | 'booking_start'
    | 'booking_complete';
  productId?: number;
  productName?: string;
  variant?: 'A' | 'B';
  device: 'mobile' | 'desktop' | 'tablet';
  trafficSource: 'Direct' | 'Organic Search' | 'Facebook' | 'Instagram' | 'Google Ads' | 'Campaign' | 'Other';
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  campaignId?: string;
  orderId?: number;
  orderNumber?: string;
  revenue?: number;
  durationSeconds?: number;
  consentGranted?: boolean;
  timestamp: string;
}

export interface DynamicCategory {
  id: string;
  name: string;
  banglaName: string;
  mainDepartment: "Women's Clothing" | "Girls' Clothing" | 'Jewellery' | 'Skincare' | 'Makeup & Beauty' | 'Hair & Personal Care' | 'Bags & Accessories' | 'Footwear';
  subcategories: string[];
  image?: string;
  icon?: string;
  sortOrder: number;
  isActive: boolean;
  seoTitle?: string;
  seoDescription?: string;
  storeId?: string;
}

export interface ReferralCampaignConfig {
  isEnabled: boolean;
  discountPercentage: number; // default: 5
  minimumOrderAmount: number;
  maximumDiscountAmount: number;
  startDate?: string;
  endDate?: string;
  eligibleCategories: string[];
  rewardAfterDelivery: boolean;
  allowCouponCombination: boolean;
  referrerRewardEnabled: boolean;
  referredCustomerRewardEnabled: boolean;
  usageLimitPerCustomer: number;
}

export interface ReferralCustomerRecord {
  id: string;
  referrerName: string;
  referrerPhone: string;
  referralCode: string;
  referralLink: string;
  totalClicks: number;
  successfulReferrals: number;
  pendingReferrals: number;
  rejectedReferrals: number;
  totalDiscountEarned: number;
  totalDiscountUsed: number;
  availableDiscount: number;
  status?: 'Active' | 'Inactive';
  usageLimit?: number;
  expiryDate?: string;
  rewardPercent?: number;
  createdAt: string;
}

export interface ReferralOrderReward {
  id: string;
  referralCode: string;
  referrerName: string;
  referrerPhone: string;
  referredCustomerName: string;
  referredCustomerPhone: string;
  orderId: number;
  orderAmount: number;
  discountAmount: number;
  status: 'Pending' | 'Qualified' | 'Approved' | 'Rewarded' | 'Completed' | 'Cancelled' | 'Rejected';
  rejectionReason?: string;
  createdAt: string;
  deliveredAt?: string;
  rewardedAt?: string;
}

export interface CustomerReview {
  id: string;
  productId: number;
  productName: string;
  customerName: string;
  customerPhone?: string;
  rating: number; // 1-5
  comment: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Hidden';
  reply?: string;
  verifiedPurchase?: boolean;
  customerImages?: string[];
  helpfulCount?: number;
  featured?: boolean;
  reportedCount?: number;
  productSlug?: string;
  customerId?: string;
  title?: string;
  division?: 'Dress' | 'Skincare' | 'Beauty Parlour';
  reviewSource?: 'ecommerce_product' | 'beauty_service';
  beautyServiceId?: string;
  beautyServiceName?: string;
  beautyStaffId?: string;
  beautyStaffName?: string;
  beautyBookingId?: string;
  beautyBookingNumber?: string;
  photoConsentConfirmed?: boolean;
  createdAt: string;
}

export interface HomepageSectionConfig {
  id: string;
  title: string;
  banglaTitle: string;
  type:
    | 'announcement_bar'
    | 'hero_slider'
    | 'shop_by_category'
    | 'new_arrivals'
    | 'best_sellers'
    | 'trending_products'
    | 'womens_collection'
    | 'girls_collection'
    | 'jewellery_collection'
    | 'beauty_skincare'
    | 'special_offers'
    | 'complete_look'
    | 'featured_brands'
    | 'customer_reviews'
    | 'instagram_gallery'
    | 'newsletter'
    | 'footer'
    | 'banner'
    | 'category_grid'
    | 'product_collection'
    | 'product_carousel'
    | 'service_collection'
    | 'info_about'
    | 'image_text'
    | 'promo_section'
    | 'custom_content';
  isEnabled: boolean;
  order: number;
  bannerImage?: string;
  bannerLink?: string;
  promotionalText?: string;
  selectedProductIds?: number[];
  publishStatus?: 'Published' | 'Draft' | 'Scheduled' | 'Hidden';
  scheduleStart?: string;
  scheduleEnd?: string;
  subtitle?: string;
  content?: string;
  ctaLabel?: string;
  ctaLink?: string;
  secondaryImage?: string;
  categoryFilter?: string;
  divisionScope?: 'dress' | 'skincare' | 'beauty' | 'all';
  layoutVariant?: string;
  maxItems?: number;
  status?: 'Published' | 'Draft' | 'Scheduled' | 'Hidden';
  scheduledStart?: string;
  scheduledEnd?: string;
  customHtml?: string;
}

export interface ProductGalleryItem {
  id: string;
  mediaId?: string;
  url: string;
  altText?: string;
  caption?: string;
  isMain?: boolean;
}

export interface MediaRecord {
  id: string;
  fileName: string;
  originalFileName: string;
  storagePath: string;
  thumbnailPath: string;
  optimizedPath?: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  altText: string;
  caption?: string;
  folder: 'Products' | 'Banners' | 'Pages' | 'Logos' | 'Landing Pages' | 'Documents' | 'Videos' | 'Fonts' | 'Uncategorized';
  uploadedBy: string;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  subcategory?: string;
  mainDepartment?: "Women's Clothing" | "Girls' Clothing" | 'Jewellery' | 'Skincare' | 'Makeup & Beauty' | 'Hair & Personal Care' | 'Bags & Accessories' | 'Footwear';
  sku: string;
  slug?: string;
  description: string;
  price: number;
  offer: number;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountEnabled?: boolean;
  discountStartAt?: string;
  discountEndAt?: string;
  stock: number;
  damagedStock?: number;
  quarantineStock?: number;
  costPrice?: number; // for Profit per order calculation
  image: string;
  hoverImage?: string;
  galleryImages?: string[];
  galleryMeta?: ProductGalleryItem[];
  videoUrl?: string;
  status: 'Active' | 'Draft' | 'Out of stock' | 'Inactive';
  stitching?: 'Stitched' | 'Unstitched';
  fabric?: string;
  printType?: string;
  fit?: string;
  sizeChartUrl?: string;
  sizes?: string[];
  selectedSizes?: string[];
  sizeStock?: Record<string, number>;
  designs?: { designName: string; quantity: number }[];

  // Jewellery specifics
  material?: string;
  plating?: string;
  stone?: string;
  setDetails?: string;

  // Skincare specifics
  brand?: string;
  ingredients?: string;
  skinType?: string;
  volume?: string;
  expiryDate?: string;
  batchNumber?: string;
  usageInstructions?: string;

  // Makeup specifics
  shade?: string;
  finish?: string;

  // Supplier & Storefront visibility
  supplier?: string;
  buyingPrice?: number;
  showOnWebsite?: boolean;

  // Badges & Placement
  productDivision?: 'Dress' | 'Skincare' | 'Beauty Parlour';
  parlourConsumable?: boolean;
  lowStockThreshold?: number;
  shortDescription?: string;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isTrending?: boolean;
  isRecommended?: boolean;
  homepageVisible?: boolean;
  sortOrder?: number;
  soldCount?: number;
  weeklySold?: number;
  frequentlyBoughtWith?: number[];
  relatedProductIds?: number[];
  colorVariants?: { name: string; hex: string; imageUrl: string }[];
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  imageAlt?: string;

  storeId?: string;
  centralProductId?: string;
  productCode?: string;
  barcode?: string;
  qrCode?: string;
  maxStockThreshold?: number;
  reorderPoint?: number;
  supplierLeadTimeDays?: number;
  warehouseStocks?: {
    office: number;
    showroom: number;
    [key: string]: number;
  };
  variationGroup?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItem {
  productId: number | null;
  name: string;
  price: number;
  qty: number;
  costPrice?: number;
  size?: string;
  image?: string;
  stitching?: 'Stitched' | 'Unstitched';
  sku?: string;
}

export interface OrderStatusHistoryEntry {
  id: string;
  fromStatus: string;
  toStatus: string;
  changedBy: string;
  changedByRole: string;
  timestamp: string;
  note?: string;
}

export type BankTransferVerificationStatus =
  | 'Unpaid'
  | 'Awaiting Verification'
  | 'Verified'
  | 'Rejected'
  | 'Refunded';

export interface OrderPaymentDetails {
  provider?: 'Delivery' | 'Advance' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Bank Transfer' | string;
  accountId?: string;
  receivingBankAccountId?: string;
  receivingBankName?: string;
  last4?: string;
  customerPhone?: string;
  trxId?: string;
  senderAccountNumber?: string;
  senderAccountName?: string;
  senderBankName?: string;
  paidAmount?: number;
  paidAt?: string;
  receiptImageUrl?: string;
  verificationStatus?: BankTransferVerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
}

export type WebsiteOrderStatus = 'Processing' | 'Incomplete' | 'Hold But Not Response' | 'No Response';
export type WebsitePaymentApprovalStatus = 'On Hold' | 'Approved' | 'Cancelled';
export type OrderCallStatus = 'Not Called' | 'Tried 1x' | 'Tried 2x' | 'Tried 3x' | 'Talked';

export interface Order {
  id: number;
  storeId?: string;
  orderNumber?: string;
  inboxId?: string;
  channelType?: 'Manual' | 'Showroom' | 'Website';
  date: string;
  customer: string;
  customerId?: string;
  phone: string;
  email?: string;
  address: string;
  district?: string;
  deliveryZone?: string;
  shippingNote?: string;
  couponCode?: string;
  referralCode?: string;
  landingPageId?: number;
  landingPageSlug?: string;
  abVariant?: 'A' | 'B';
  utmSource?: string;
  utmCampaign?: string;
  loyaltyPointsRedeemed?: number;
  loyaltyPointsEarned?: number;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  paymentDetails?: OrderPaymentDetails;
  paymentVerificationStatus?: BankTransferVerificationStatus;
  source: OrderSource;
  area: DeliveryArea;
  dressSize?: string;
  customArea?: string;
  items: OrderItem[];
  subtotal: number;
  charge: number;
  discount: number;
  advance: number;
  total: number;
  due: number;
  status: OrderStatus;
  webStatus?: WebsiteOrderStatus;
  paymentApprovalStatus?: WebsitePaymentApprovalStatus;
  callStatus?: OrderCallStatus;
  statusHistory?: OrderStatusHistoryEntry[];
  previousStatus?: string;
  tags?: string[];
  rating?: number;
  note?: string;
  referenceLink?: string;
  attachmentName?: string;
  attachmentData?: string;
  isUploadedToCourier?: boolean;
  customerFraud?: boolean;
  courierFraud?: boolean;
  courierService?: string;
  courierTrackingCode?: string;
  courierStatus?: 'Pending' | 'Sent to Courier' | 'In Transit' | 'Out for Delivery' | 'Delivered' | 'Cancelled' | 'Returned';
  courierConsignmentId?: string;
  courierSentAt?: string;
  profit?: number;
  isPrinted?: boolean;
  enteredBy?: string;
  orderType?: 'manual' | 'preorder' | 'approved' | 'showroom';
  preorderBookingDate?: string;
  expectedDeliveryDate?: string;
  invoiceNo?: string;
  auditTrail?: { timestamp: string; action: string; user: string }[];
  packagingCost?: number;
  deletedAt?: string;
  deletedBy?: string;
  deliveryManId?: string;
  deliveryManName?: string;
  isExchangeReplacement?: boolean;
  linkedExchangeId?: number;
  originalOrderId?: string;
  exchangeStaffAcceptedBy?: string;
  exchangeStaffReceivedBy?: string;
  exchangeStaffCompletedBy?: string;
  warehouseId?: number | string;
  warehouseName?: string;
  customTags?: string[];
  statusTags?: string[];
  isCrossSale?: boolean;
  approvedBy?: string;
  channel?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourierService {
  id: number;
  name: string;
  contact: string;
  status: 'Active' | 'Inactive';
  iconType?: 'steadfast' | 'pathao' | 'redx' | 'paperfly' | 'ecourier' | 'sundarban' | 'carrybee' | 'personal' | 'custom';
  courierType?: 'Third-Party Courier' | 'Personal Delivery' | 'Express Hub';
  providerId?: string;
  serviceCoverage?: string;
  codAvailable?: boolean;
  isDefault?: boolean;
  defaultInsideCharge?: number;
  defaultOutsideCharge?: number;
  returnCharge?: number;
  pickupAddress?: string;
  pickupContact?: string;
  pickupPhone?: string;
  serviceAreas?: string[];
  webhookUrl?: string;
  webhookVerified?: boolean;
  connectionStatus?: 'Connected' | 'Disconnected' | 'Error';
  lastSyncAt?: string;
  apiKey?: string;
  courierSecretKey?: string;
  storeId?: string;
  clientId?: string;
  token?: string;
  baseUrl?: string;
  extraParams?: string;
  hasCredentials?: boolean;
}

export type NormalizedShipmentStatus =
  | 'Booking Pending'
  | 'Booked'
  | 'Pickup Requested'
  | 'Picked Up'
  | 'In Transit'
  | 'Reached Hub'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Delivery Failed'
  | 'Return Initiated'
  | 'Returned to Warehouse'
  | 'Cancelled';

export interface ShipmentTrackingEventItem {
  id: string;
  status: NormalizedShipmentStatus;
  providerStatus?: string;
  timestamp: string;
  location: string;
  note: string;
  source: 'api' | 'webhook' | 'manual';
  rawResponse?: Record<string, any>;
}

export interface ShipmentRecord {
  id: string;
  orderId: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  district?: string;
  area?: string;
  orderSource?: string;
  courierId?: string;
  courierName: string;
  consignmentId: string;
  trackingCode: string;
  shipmentDate: string;
  pickupDate?: string;
  expectedDeliveryDate?: string;
  parcelWeightKg: number;
  codAmount: number;
  deliveryCharge: number;
  shipmentStatus: NormalizedShipmentStatus;
  trackingStatus: string;
  providerRawStatus?: string;
  courierRemarks?: string;
  lastTrackingUpdate?: string;
  lastSyncTimestamp?: string;
  syncErrorDetails?: string;
  timeline: ShipmentTrackingEventItem[];
  manifestId?: string;
  pickupRequestId?: string;
  linkedExchangeId?: number;
  exchangeLeg?: 'original' | 'replacement' | 'return';
  originalOrderId?: string;
  exchangeDeliveryLocked?: boolean;
  apiResponseSummary?: string;
  bookedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PickupRequestRecord {
  id: string;
  pickupReferenceId: string;
  courierId: string;
  courierName: string;
  pickupMode: 'API' | 'Manual';
  pickupLocation: string;
  pickupAddress: string;
  pickupContact: string;
  pickupPhone: string;
  shipmentIds: string[];
  status: 'Requested' | 'Scheduled' | 'Picked Up' | 'Failed' | 'Cancelled';
  pickupDate: string;
  failureReason?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
}

export interface ShipmentManifestRecord {
  id: string;
  manifestNumber: string;
  manifestDate: string;
  courierName: string;
  pickupLocation: string;
  shipmentIds: string[];
  shipmentCount: number;
  totalCod: number;
  status: 'Draft' | 'Ready' | 'Handed Over';
  handoverStaff?: string;
  handoverTime?: string;
  handoverConfirmed?: boolean;
  createdAt: string;
  createdBy: string;
}

export interface CourierReturnRecord {
  id: string;
  returnCode: string;
  orderId: number;
  orderNumber: string;
  shipmentId?: string;
  courierName: string;
  originalConsignmentId: string;
  returnConsignmentId: string;
  customerName: string;
  customerPhone: string;
  returnReason: string;
  returnStatus:
    | 'Initiated'
    | 'In Transit'
    | 'Arrived Hub'
    | 'Pending Receipt'
    | 'Received at Warehouse'
    | 'Inspected'
    | 'Closed';
  returnDate: string;
  expectedWarehouseArrival?: string;
  actualArrival?: string;
  assignedReceivingStaff?: string;
  receivedBy?: string;
  linkedExchangeId?: number;
  history: { timestamp: string; status: string; actor: string; note?: string }[];
}

export interface FailedDeliveryCase {
  id: string;
  orderId: number;
  orderNumber: string;
  shipmentId?: string;
  courierName: string;
  customerName: string;
  customerPhone: string;
  failedReason: string;
  attemptCount: number;
  lastAttemptDate: string;
  customerContactStatus: 'Not Contacted' | 'Contacted - Rescheduled' | 'No Answer' | 'Confirmed Return' | 'Resolved';
  nextAction: 'Contact Customer' | 'Retry Delivery' | 'Reschedule Delivery' | 'Change Courier' | 'Initiate Return' | 'Manual Follow-up';
  notes?: string;
  updatedAt: string;
}

export type DeliveryExceptionType =
  | 'Delayed Parcel'
  | 'Incorrect Address'
  | 'Customer Unavailable'
  | 'Customer Refused'
  | 'Courier Pickup Failure'
  | 'Delivery Attempt Failure'
  | 'Parcel Lost'
  | 'Parcel Damaged'
  | 'Unusual Tracking Status'
  | 'Return Delay'
  | 'API Error'
  | 'COD Mismatch';

export interface DeliveryExceptionRecord {
  id: string;
  exceptionCode: string;
  orderId: number;
  orderNumber: string;
  shipmentId?: string;
  courierName: string;
  exceptionType: DeliveryExceptionType;
  description: string;
  createdDate: string;
  assignedStaff: string;
  resolutionStatus: 'Open' | 'In Progress' | 'Resolved' | 'Escalated';
  resolutionNotes?: string;
  resolutionHistory: { timestamp: string; status: string; actor: string; note: string }[];
}

export type ExchangeTwoWayStatus =
  | 'Requested'
  | 'Pending'
  | 'Processing'
  | 'Replacement Dispatched'
  | 'Dispatched'
  | 'In Transit'
  | 'Out for Delivery'
  | 'Original Return In Transit'
  | 'Original Received Pending Check'
  | 'Replacement Delivered / Original Collected'
  | 'Original Returning to Warehouse'
  | 'Original Product Received'
  | 'Received Accepted'
  | 'Exchange Accepted'
  | 'Delivered'
  | 'Exchange Completed'
  | 'Cancelled'
  | 'Rejected';

export interface ExchangeConsignmentInfo {
  courier?: string;
  courierName?: string;
  consignmentId?: string;
  trackingCode?: string;
  status?: string;
  updatedAt?: string;
}

export interface ExchangeItemLine {
  productId?: number | null;
  name: string;
  sku?: string;
  size?: string;
  color?: string;
  qty: number;
  price: number;
  condition?: 'Good' | 'Damaged' | 'Defective' | 'Size Mismatch';
}

export interface ExchangeReceivingCheck {
  skuVerified: boolean;
  sizeVerified: boolean;
  colorVerified: boolean;
  qtyVerified: boolean;
  conditionStatus: 'Good / Resellable' | 'Damaged' | 'Repair Required' | 'Rejected';
  discrepancyNote?: string;
  receivedAt?: string;
  receivedBy?: string;
  acceptedAt?: string;
  acceptedBy?: string;
}

export interface ExchangeRecord {
  id: number;
  storeId?: string;
  exchangeNumber?: string;
  orderId: string;
  originalOrderId?: string;
  previousExchangeId?: number;
  exchangeCountNumber?: number;
  replacementOrderId?: number;
  customer: string;
  phone: string;
  oldDress: string;
  newDress: string;
  charge: number;
  status: 'Requested' | 'Approved' | 'Picked Up' | 'Completed' | 'Rejected';
  twoWayStatus?: ExchangeTwoWayStatus;
  exchangeType?: 'size' | 'product' | 'partial' | 'multi';
  deliveryStatusLocked?: boolean;
  receivedAccepted?: boolean;
  originalTotal?: number;
  replacementTotal?: number;
  priceDifference?: number;
  deliveryFeePayer?: 'customer' | 'store' | 'split';
  deliveryManId?: string;
  deliveryManName?: string;
  originalItems?: ExchangeItemLine[];
  replacementItems?: ExchangeItemLine[];
  originalConsignment?: ExchangeConsignmentInfo;
  replacementConsignment?: ExchangeConsignmentInfo;
  returnConsignment?: ExchangeConsignmentInfo;
  assignedReceivingStaffId?: number;
  assignedReceivingStaffName?: string;
  acceptedBy?: string;
  acceptedAt?: string;
  receivedBy?: string;
  receivedAt?: string;
  completedBy?: string;
  completedAt?: string;
  receivingCheck?: ExchangeReceivingCheck;
  inspectionId?: string;
  inspectionResult?: 'Pending Inspection' | 'Good / Resellable' | 'Damaged' | 'Repair Required' | 'Rejected' | 'Disposal / Scrap';
  note: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReturnedInspectionRecord {
  id: string;
  exchangeId: number;
  exchangeNumber: string;
  orderId: string;
  productId?: number | null;
  productName: string;
  sku: string;
  size?: string;
  color?: string;
  qty: number;
  condition: 'Pending Inspection' | 'Good / Resellable' | 'Damaged' | 'Repair Required' | 'Rejected' | 'Disposal / Scrap';
  stockReentered: boolean;
  warehouseName: string;
  inspectedBy?: string;
  inspectedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  note?: string;
  createdAt: string;
}

export interface ExchangePolicyConfig {
  allowMultipleExchanges: boolean;
  maxExchangesPerOrder: number;
  maxExchangesPerCustomer: number;
  validityDays: number;
  allowSizeExchange: boolean;
  allowProductExchange: boolean;
  allowPartialExchange: boolean;
  allowSecondThirdExchange: boolean;
  requireReceivingAcceptanceForDelivery: boolean;
  requireInspectionBeforeRestock: boolean;
  defaultDeliveryFee: number;
  feePayer: 'customer' | 'store' | 'split';
  updatedAt?: string;
  updatedBy?: string;
}

export interface ExchangePolicyAuditEntry {
  id: string;
  timestamp: string;
  changedBy: string;
  role: string;
  summary: string;
  previousPolicy: ExchangePolicyConfig;
  newPolicy: ExchangePolicyConfig;
}

export interface CustomLandingTemplate {
  id: string;
  name: string;
  category: string;
  layoutStructure: string;
  description: string;
  conversionRate: string;
  rating: number;
  lastUpdated: string;
  tier: 'Free' | 'Premium';
  featuredProductCategory: string;
  previewImage: string;
  badges: string[];
  blockTypes: string[];
  blocks?: any[];
  createdBy?: string;
  isCustom?: boolean;
  isDefault?: boolean;
  isArchived?: boolean;
  archivedAt?: string;
  createdAt?: string;
}

export interface StaffActivityNotification {
  id: string;
  staffName: string;
  staffRole: string;
  action: string;
  target: string;
  timestamp: string;
  isRead: boolean;
}

export interface StaffMember {
  id: number;
  employeeId?: string;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role:
    | 'Founder'
    | 'Super Admin'
    | 'Admin'
    | 'Manager'
    | 'HR Manager'
    | 'Accountant'
    | 'Sales Manager'
    | 'POS Cashier'
    | 'Inventory Manager'
    | 'Order Manager'
    | 'Courier Operator'
    | 'Marketing Manager'
    | 'Staff'
    | 'Showroom Staff'
    | 'Merchant'
    | 'Product Manager'
    | 'Inventory & Stock Manager'
    | 'Delivery & Courier Manager'
    | 'Customer Support Executive'
    | 'Support Agent'
    | 'Marketing & Growth'
    | 'Accounts Manager'
    | 'Custom Role';
  customRoleName?: string;
  department?: string;
  designation?: string;
  employmentType?: 'Full Time' | 'Part Time' | 'Contract' | 'Intern' | 'Temporary';
  joiningDate?: string;
  reportingManager?: string;
  businessCategory?: BusinessCategoryScope;
  workLocation?: string;
  branchId?: string;
  dateOfBirth?: string;
  gender?: 'Female' | 'Male' | 'Other' | '';
  nidNumber?: string;
  presentAddress?: string;
  permanentAddress?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyRelation?: string;
  profilePhoto?: string;
  internalNotes?: string;
  permissions: {
    canEditOrders: boolean;
    canDeleteOrders: boolean;
    canApproveRefund: boolean;
    canViewProfit: boolean;
    canManageProducts: boolean;
    canShowroomPOS?: boolean;
    canCourierSend?: boolean;
    canExportData?: boolean;
    canSuperEdit?: boolean;
  };
  status: 'Active' | 'Inactive';
  isActiveStatus?: boolean;
  deactivationReason?: string;
  deactivatedBy?: string;
  deactivatedAt?: string;
  activatedBy?: string;
  activatedAt?: string;
  lastLoginAt?: string;
  lastActiveAt?: string;
  lastInactiveAt?: string;
  salaryAmount?: number;
  allowances?: number;
  paymentMethod?: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
  paymentAccountNumber?: string;
  shiftName?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  invitationStatus?: 'Not Sent' | 'Sent' | 'Accepted';
  invitedAt?: string;
  isDraft?: boolean;
  allowedPageIds?: string[];
  grantedPermissions?: string[];
  isVerified?: boolean;
  verificationCode?: string;
  documents?: MerchantDocument[];
  createdAt?: string;
  updatedAt?: string;
}

export interface IdSeriesEntry {
  prefix: string;
  nextNumber: number;
  padLength: number;
  format?: string;
}

export interface IdSeriesConfig {
  websiteOrder: IdSeriesEntry;
  manualOrder: IdSeriesEntry;
  productCode: IdSeriesEntry;
  inboxId: IdSeriesEntry;
}

export type PrintFormatType = 'A4' | '80mm' | 'thermal' | 'sticker' | 'stickerOnly' | 'custom';

export interface InvoicePrintSettings {
  defaultFormat: PrintFormatType;
  customWidthMm?: number;
  customHeightMm?: number;
  showLogo: boolean;
  showFooter: boolean;
  showBarcode: boolean;
  headerNote?: string;
  footerNote?: string;
}

export interface SystemConfig {
  dhakaFee: number;
  outsideFee: number;
  subDhakaFee: number;
  whatsapp: string;
  user: string;
  password: string;
  storeName?: string;
  storeAddress?: string;
  currencySymbol?: string;
  defaultCourier?: string;
  orderPrefix?: string;
  taxRate?: number;
  ordersRetentionDays?: 30 | 90;
  idSeries?: IdSeriesConfig;
  printSettings?: InvoicePrintSettings;
  exchangePolicy?: ExchangePolicyConfig;
  exchangePolicyAudits?: ExchangePolicyAuditEntry[];
  courierPreferences?: {
    returnChargeRule: 'flat' | 'percent' | 'free';
    defaultReturnCharge: number;
    trackingSyncIntervalMin: number;
    autoSyncTracking: boolean;
    notifyOnException: boolean;
    notifyOnCodMismatch: boolean;
  };
  generalSettings?: {
    adminPanelName?: string;
    storeLogoUrl?: string;
    faviconUrl?: string;
    defaultTheme?: 'white' | 'dark';
    defaultDashboardPage?: string;
    defaultLandingPage?: string;
    sidebarCollapsed?: boolean;
    sidebarBehavior?: 'auto_hide' | 'always_expanded' | 'click_to_pin' | 'compact_rail';
    defaultTableRows?: 10 | 25 | 50 | 100;
    defaultPagination?: 'numbered' | 'compact' | 'load_more';
    defaultDashboardLayout?: 'executive_cards' | 'compact_ops' | 'split_analytics';
    dateFormat?: string;
    timeFormat?: '12h' | '24h';
    timezone?: string;
    weekStartsOn?: 'Saturday' | 'Sunday' | 'Monday';
    dateRangeDefault?: 'today' | 'last_7_days' | 'last_30_days' | 'this_month';
    contactEmail?: string;
    contactPhone?: string;
    contactAddress?: string;
    defaultCurrency?: string;
    currencySymbol?: string;
    currencyPosition?: 'before' | 'after';
    decimalPlaces?: 0 | 2;
    thousandSeparator?: ',' | '.' | ' ';
    numberFormat?: 'intl' | 'south_asian';
    compactMode?: boolean;
    tableDensity?: 'compact' | 'comfortable';
    cardLayoutPreference?: '2_column' | '3_column' | '4_column';
    confirmBeforeDelete?: boolean;
    confirmBeforeImportantActions?: boolean;
    autoRefreshDashboard?: boolean;
    autoRefreshIntervalSec?: 30 | 60 | 300;
    rememberLastOpenPage?: boolean;
    enableKeyboardShortcuts?: boolean;
    storeStatus?: 'Live' | 'Scheduled' | 'Maintenance';
  };
  previousConfigSnapshot?: Record<string, any> | null;
  websiteConfig?: {
    websiteName?: string;
    websiteTitle?: string;
    websiteUrl?: string;
    primaryDomain?: string;
    websiteStatus?: 'Online' | 'Maintenance' | 'Catalog Only';
    websiteVisibility?: 'public' | 'private' | 'coming_soon';
    defaultHomepage?: string;
    defaultHomepageMode?: 'editorial' | 'collections' | 'flash_sale';
    defaultLanguage?: 'en' | 'bn';
    websiteTimezone?: string;
    websiteDescription?: string;
    headerEnabled?: boolean;
    footerEnabled?: boolean;
    stickyNavigation?: boolean;
    logoUrl?: string;
    mobileLogoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
    websiteFont?: string;
    headerLayout?: 'classic' | 'centered' | 'minimal';
    footerLayout?: 'multi_column' | 'compact' | 'newsletter_focus';
    sections?: Record<'dress' | 'skincare' | 'beauty_parlour', {
      enabled: boolean;
      name: string;
      slugUrl: string;
      logoUrl?: string;
      bannerUrl?: string;
      homepageConfig?: string;
      categoryDisplay?: 'grid' | 'carousel' | 'list';
      itemDisplay?: 'cards' | 'editorial';
      contactPhone?: string;
      contactEmail?: string;
      seoTitle?: string;
      seoDescription?: string;
      offerText?: string;
      navigationLabel?: string;
      showHeroBanner?: boolean;
      showCategorySection?: boolean;
      showFeaturedSection?: boolean;
    }>;
    defaultMetaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    defaultOgImage?: string;
    robotsConfig?: string;
    sitemapEnabled?: boolean;
    canonicalUrlBase?: string;
    searchEngineVisibility?: boolean;
    fbPixelId?: string;
    ga4MeasurementId?: string;
    businessPhone?: string;
    whatsappNumber?: string;
    supportEmail?: string;
    facebookUrl?: string;
    instagramUrl?: string;
    tiktokUrl?: string;
    contactPageDetails?: string;
    storeAddress?: string;
    maintenanceMode?: boolean;
    maintenanceMessage?: string;
    maintenanceImage?: string;
    allowedAdminIp?: string;
    temporaryAccess?: boolean;
    estimatedRestorationTime?: string;
    wishlistEnabled?: boolean;
    guestCheckoutEnabled?: boolean;
    customerRegistrationEnabled?: boolean;
    loginWithPassword?: boolean;
    loginWithOtp?: boolean;
    otpMaxAttempts?: number;
    otpResendCooldownSec?: number;
    singleAccountPerPhone?: boolean;
    loginWithGoogle?: boolean;
    loginWithFacebook?: boolean;
    cartDrawerEnabled?: boolean;
    cartAutoSave?: boolean;
    checkoutRequirePhone?: boolean;
    checkoutRequireEmail?: boolean;
    showCodCheckout?: boolean;
    showAdvanceBreakdown?: boolean;
    showDeliveryChargePreview?: boolean;
    productsPerPage?: number;
    defaultProductView?: 'grid' | 'list';
    defaultSort?: 'newest' | 'popular' | 'price_asc' | 'price_desc';
    showAvailableStock?: boolean;
    showSoldCountBadge?: boolean;
    showWeeklySold?: boolean;
    showLimitedStockWarning?: boolean;
    showStarRating?: boolean;
    showReviewCount?: boolean;
    showDiscountBadge?: boolean;
    showTrendingBadge?: boolean;
    showBestSellerBadge?: boolean;
    showNewBadge?: boolean;
    showOutOfStockStatus?: boolean;
    reviewsEnabled?: boolean;
    reviewModerationMode?: 'auto_publish' | 'admin_approve';
    shopTheLookEnabled?: boolean;
    lowStockThreshold?: number;
    outOfStockBehavior?: 'show_badge' | 'hide';
    allowPreorderOnStockout?: boolean;
    announcementBarEnabled?: boolean;
    announcementBarText?: string;
  };
  orderSettings?: {
    enableWebsiteOrders?: boolean;
    guestCheckoutEnabled?: boolean;
    requireCustomerPhone?: boolean;
    requireCustomerAddress?: boolean;
    requireCustomerName?: boolean;
    orderSourceTracking?: boolean;
    defaultOrderSource?: string;
    orderProcessingMode?: 'manual' | 'semi_auto' | 'auto';
    orderNumberFormat?: string;
    startingOrderNumber?: number;
    resetFrequency?: 'never' | 'yearly' | 'monthly';
    idMode?: 'shared' | 'section';
    dressOrderPrefix?: string;
    skincareOrderPrefix?: string;
    beautyBookingFormat?: string;
    backupBeforeDeletedPurge?: boolean;
    enforceSequentialTransitions?: boolean;
    customStatuses?: {
      id: string;
      label: string;
      enabled: boolean;
      color: string;
      description: string;
      notifyCustomer: boolean;
      nextAllowed: string[];
    }[];
    manualConfirmation?: boolean;
    autoConfirmation?: boolean;
    autoConfirmPaidOrders?: boolean;
    autoConfirmVerifiedCod?: boolean;
    confirmationRequired?: boolean;
    confirmationDeadlineHours?: number;
    confirmedOrderNotification?: boolean;
    customerConfirmationMessage?: string;
    adminConfirmationAlert?: boolean;
    officialWhatsappAlert?: string;
    cancellationAllowed?: boolean;
    allowCancelBeforeShip?: boolean;
    cancellationDeadlineHours?: number;
    adminApprovalRequired?: boolean;
    cancelAfterProcessingRule?: string;
    cancelAfterShipmentRule?: string;
    restoreReservedStockOnCancel?: boolean;
    cancellationReasons?: string[];
    allowEditBeforeShip?: boolean;
    codEnabled?: boolean;
    codAvailability?: 'all_zones' | 'dhaka_only' | 'verified_only';
    codRestrictions?: string;
    codConfirmationRequired?: boolean;
    codAdvancePayment?: boolean;
    codOrderLimit?: number;
    codMinSuccessRatio?: number;
    codFee?: number;
    duplicateOrderDetection?: boolean;
    samePhoneRestriction?: boolean;
    repeatOrderCooldownMinutes?: number;
    minOrderAmount?: number;
    maxOrderAmount?: number;
    productQuantityLimit?: number;
    stockValidation?: boolean;
    stockReservationEnabled?: boolean;
    reserveOnPending?: boolean;
    stockReservationMinutes?: number;
    checkoutValidation?: boolean;
    orderEditPermissionRole?: string;
    unpaidAutoCancelMinutes?: number;
    preorderEnabled?: boolean;
    preorderDepositPercent?: number;
    preorderDeliveryDays?: number;
    preorderBalanceDueStage?: 'before_dispatch' | 'on_delivery';
    preorderRefundDepositOnCancel?: boolean;
    enableCustomerNotes?: boolean;
    enableInternalNotes?: boolean;
    requireCancelReason?: boolean;
  };
  deliveryRules?: {
    freeDeliveryEnabled?: boolean;
    minOrderForFreeDelivery?: number;
    subDhakaAreas?: string[];
    specialAreaCharges?: { id: string; areaName: string; charge: number; enabled: boolean }[];
    heavyProductCharge?: number;
    additionalItemCharge?: number;
    sectionCharges?: { dress: number; skincare: number };
    orderValueRules?: { id: string; minOrder: number; maxOrder: number; charge: number; enabled: boolean }[];
    weightRules?: { id: string; maxKg: number; charge: number; enabled: boolean }[];
    insideDhakaEta?: string;
    subDhakaEta?: string;
    outsideDhakaEta?: string;
    holidayDelivery?: boolean;
    maxDeliveryAttempts?: number;
    failedDeliveryRule?: string;
    rtoRule?: string;
    partialDeliveryRule?: string;
    deliveryRestrictions?: string;
    deliveryInstructions?: string;
    chargeCalculationMode?: 'flat' | 'zone_weight' | 'free_above_threshold';
    personalDeliveryEnabled?: boolean;
    personalServiceName?: string;
    personalArea?: string;
    personalCharge?: number;
    personalSchedule?: string;
    personalEta?: string;
    personalStatus?: 'Active' | 'Paused';
    defaultDeliveryMethod?: 'courier' | 'personal' | 'showroom_pickup';
    allowedDistrictsNote?: string;
    areaConfigs?: {
      id: string;
      district: string;
      area: string;
      subareas: string[];
      charge: number;
      eta: string;
      enabled: boolean;
      couriers: { Steadfast: boolean; Pathao: boolean; RedX: boolean };
    }[];
    returnEligibilityDays?: number;
    returnReasons?: string[];
    exchangeEligibilityDays?: number;
    exchangeDeliveryCharge?: number;
    originalProductCollection?: string;
    replacementDispatchRule?: string;
    replacementPriceRule?: 'equal_or_higher' | 'any_price' | 'exact_value';
    exchangeCourierRule?: string;
    courierSettlementRules?: {
      courier: 'Steadfast' | 'Pathao' | 'RedX';
      baseCharge: number;
      codSettlementDays: string;
      settlementCycle: string;
    }[];
  };
  paymentRules?: {
    cardPaymentEnabled?: boolean;
    onlinePaymentEnabled?: boolean;
    otherManualEnabled?: boolean;
    methodOrder?: string[];
    methods?: {
      id: string;
      name: string;
      displayName: string;
      type: 'COD' | 'MFS' | 'Bank' | 'Card' | 'Gateway' | 'Manual';
      enabled: boolean;
      minAmount: number;
      maxAmount: number;
      sections: ('dress' | 'skincare' | 'beauty_parlour')[];
      orderTypes: ('website' | 'manual' | 'preorder')[];
      sortOrder: number;
      accountNumber?: string;
      accountType?: string;
      verificationNote?: string;
      instructions?: string;
      trxIdRequired?: boolean;
      referenceRequired?: boolean;
      bankName?: string;
      accountName?: string;
      branch?: string;
      routingNumber?: string;
    }[];
    codMinOrder?: number;
    codMaxOrder?: number;
    advancePaymentEnabled?: boolean;
    advanceMode?: 'fixed' | 'percentage';
    advancePercent?: number;
    advanceAmount?: number;
    advanceForRiskyOrders?: boolean;
    advanceForSpecialProducts?: boolean;
    advanceForOutsideDhaka?: boolean;
    advanceDeliveryRequired?: boolean;
    prepaidRequiredAbove?: number;
    advanceDeadlineHours?: number;
    advanceRefundRules?: string;
    paymentInstructions?: string;
    bankTransferInstructions?: string;
    requireTrxIdVerification?: boolean;
    requirePaymentScreenshot?: boolean;
    autoVerificationIfSupported?: boolean;
    verificationStaffRole?: string;
    pendingPaymentAlertMinutes?: number;
    paymentTimeoutMinutes?: number;
    refundEligibilityDays?: number;
    refundApprovalRequired?: boolean;
    refundDeadlineDays?: number;
    refundReasons?: string[];
    refundMethodDefault?: 'original' | 'bkash' | 'nagad' | 'bank' | 'store_credit';
    allowFullRefund?: boolean;
    allowPartialRefund?: boolean;
    refundProcessingDays?: number;
    refundNotifyCustomer?: boolean;
    failedPaymentHandling?: string;
    paymentRetryLimit?: number;
    codPlusAdvanceCombo?: boolean;
    taxEnabled?: boolean;
    taxType?: 'inclusive' | 'exclusive';
    taxAppliesToShipping?: boolean;
    taxRulesList?: { id: string; name: string; rate: number; section: string; active: boolean }[];
  };
  businessProfile?: {
    legalBusinessName?: string;
    businessLogoUrl?: string;
    businessAddress?: string;
    businessPhone?: string;
    supportPhone?: string;
    businessEmail?: string;
    businessWebsite?: string;
    businessRegNo?: string;
    tradeLicenseNo?: string;
    tradeLicenseExpiryDate?: string;
    tradeLicenseReminderDays?: number;
    binVatNumber?: string;
    tinNumber?: string;
    ownerName?: string;
    ownerPhone?: string;
    authorizedContactName?: string;
    authorizedContactPhone?: string;
    facebookUrl?: string;
    instagramUrl?: string;
    tiktokUrl?: string;
    youtubeUrl?: string;
    whatsappBusinessNumber?: string;
    workingHours?: string;
    weeklyOffDays?: string[];
    signatureText?: string;
    stampText?: string;
    signatureImageUrl?: string;
    stampImageUrl?: string;
    showOnInvoice?: boolean;
    showOnDocuments?: boolean;
    sectionProfiles?: Record<'dress' | 'skincare' | 'beauty_parlour', {
      sectionName: string;
      sectionLogoUrl?: string;
      sectionAddress: string;
      sectionPhone: string;
      sectionEmail: string;
      invoiceTitleName: string;
      invoiceFooterText: string;
      businessInfoNote: string;
    }>;
  };
  invoiceSettingsExtended?: {
    invoicePrefix?: string;
    invoiceNumberFormat?: string;
    startingInvoiceNumber?: number;
    resetFrequency?: 'yearly' | 'monthly' | 'never';
    invoiceTitle?: string;
    enableOrderInvoice?: boolean;
    enableShowroomInvoice?: boolean;
    enableExchangeInvoice?: boolean;
    enableRefundReceipt?: boolean;
    enablePurchaseDocument?: boolean;
    showBusinessDetails?: boolean;
    showCustomerDetails?: boolean;
    showOrderInfo?: boolean;
    showProductDetails?: boolean;
    showSkuBarcode?: boolean;
    showQty?: boolean;
    showPrice?: boolean;
    showSubtotal?: boolean;
    showDiscount?: boolean;
    showDeliveryCharge?: boolean;
    showTax?: boolean;
    showTotalAmount?: boolean;
    showPaidDueAmount?: boolean;
    showPaymentInfo?: boolean;
    showTerms?: boolean;
    showSignature?: boolean;
    showQrBarcode?: boolean;
    termsText?: string;
    pdfOrientation?: 'portrait' | 'landscape';
    fontSizePx?: number;
    logoPosition?: 'left' | 'center' | 'top';
    tableLayout?: 'compact' | 'standard' | 'detailed';
    printMarginMm?: number;
    showQrOnPrint?: boolean;
    showBarcodeOnPrint?: boolean;
    showCustomerPhoneOnPrint?: boolean;
    showAddressOnPrint?: boolean;
    showPaymentOnPrint?: boolean;
    autoPrintOnComplete?: boolean;
  };
  notificationRules?: {
    adminNotifications?: boolean;
    websiteNotifications?: boolean;
    customerNotifications?: boolean;
    refundAlerts?: boolean;
    exchangeAlerts?: boolean;
    marketingAlerts?: boolean;
    staffAlerts?: boolean;
    systemAlerts?: boolean;
    emailChannel?: boolean;
    smsChannel?: boolean;
    whatsappChannel?: boolean;
    browserChannel?: boolean;
    pushChannel?: boolean;
    soundVolume?: number;
    soundMuted?: boolean;
    selectedSoundId?: 'chime' | 'bell' | 'pop' | 'harp' | 'pulse';
    desktopNotifications?: boolean;
    notificationGrouping?: boolean;
    notificationDurationSec?: number;
    autoDismiss?: boolean;
    recipients?: string;
    recipientPhones?: string;
    defaultPriority?: 'low' | 'normal' | 'high' | 'critical';
    quietHoursEnabled?: boolean;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    emergencyInQuietHours?: boolean;
    retentionDays?: number;
    adminEventRules?: {
      eventKey: string;
      category: string;
      label: string;
      enabled: boolean;
      priority: 'Low' | 'Medium' | 'High' | 'Urgent';
      recipientRole: string;
      channel: 'In-App' | 'Email' | 'SMS' | 'WhatsApp' | 'Push';
      sound: 'chime' | 'bell' | 'pop' | 'harp' | 'pulse';
      desktop: boolean;
      escalateMinutes: number;
      escalateToRole: string;
      thresholdValue?: number;
    }[];
    customerEventRules?: {
      eventKey: string;
      label: string;
      enabled: boolean;
      channel: 'SMS' | 'Email' | 'WhatsApp';
      templateId: string;
    }[];
    channelConfigs?: {
      id: 'in_app' | 'email' | 'sms' | 'whatsapp' | 'browser' | 'push';
      label: string;
      enabled: boolean;
      provider: string;
      isDefault: boolean;
      backupChannel: string;
      failoverEnabled: boolean;
    }[];
    templates?: {
      id: string;
      name: string;
      eventKey: string;
      subject: string;
      bodyEn: string;
      bodyBn: string;
      active: boolean;
    }[];
  };
  backupScheduleConfig?: {
    autoDailyBackup?: boolean;
    dailyBackupTime?: string;
    autoWeeklyBackup?: boolean;
    weeklyBackupDay?: string;
    weeklyBackupTime?: string;
    autoMonthlyBackup?: boolean;
    monthlyBackupDay?: number;
    monthlyBackupTime?: string;
    preUpdateBackup?: boolean;
    timezone?: string;
    retentionCount?: number;
    weeklyRetentionWeeks?: number;
    monthlyRetentionMonths?: number;
    manualRetentionDays?: number;
    retryAttempts?: number;
    retryIntervalMin?: number;
    backupTimeoutMin?: number;
    missedBackupHandling?: 'run_immediately' | 'wait_next_window';
    backupWindow?: string;
    preventOverlappingJobs?: boolean;
    immutableBackups?: boolean;
    storageLocation?: 'server_private' | 'local_download';
    storageTargetType?: 'private_server' | 'aws_s3' | 'gcs' | 'azure_blob' | 'sftp' | 's3_compatible';
    rpoTargetMinutes?: number;
    rtoTargetMinutes?: number;
    notifyEvents?: string[];
    notifyRecipients?: string[];
    notifyInApp?: boolean;
    notifyEmail?: boolean;
    notifySms?: boolean;
    backupHistory?: {
      id: string;
      type: 'Full' | 'Database' | 'Orders' | 'Customers' | 'Products' | 'Inventory' | 'Finance' | 'Reports';
      format: 'JSON' | 'CSV' | 'Excel';
      createdAt: string;
      createdBy: string;
      status: 'Verified' | 'Completed';
      sizeLabel: string;
    }[];
  };
  securityPolicy?: {
    loginMethod?: 'username_email_phone' | 'email_only' | 'username_only';
    minPasswordLength?: number;
    requireUppercase?: boolean;
    requireLowercase?: boolean;
    requireNumber?: boolean;
    requireSpecialChar?: boolean;
    passwordExpiryDays?: number;
    preventPasswordReuseCount?: number;
    forcePasswordChangeNextLogin?: boolean;
    requireTwoFactorForAdmin?: boolean;
    twoFactorEnabled?: boolean;
    twoFactorRequiredSuperAdmin?: boolean;
    twoFactorOptionalStaff?: boolean;
    smsOtp2faEnabled?: boolean;
    maxLoginAttempts?: number;
    lockoutMinutes?: number;
    loginAttemptMonitoring?: boolean;
    suspiciousLoginDetection?: boolean;
    notifyOnNewDeviceIp?: boolean;
    rememberMeEnabled?: boolean;
    captchaEnabled?: boolean;
    sessionTimeoutMinutes?: number;
    ipRestrictions?: string;
    trackTrustedDevices?: boolean;
    apiRateLimitPerMin?: number;
    maxUploadMb?: number;
    allowedUploadMimeTypes?: string;
    maskSensitivePhones?: boolean;
    dataRetentionDays?: number;
    protectPrimaryAdmin?: boolean;
  };
  languageRegion?: {
    defaultLanguage?: 'en' | 'bn';
    adminLanguage?: 'en' | 'bn';
    websiteLanguage?: 'en' | 'bn';
    allowLanguageSwitch?: boolean;
    timezone?: string;
    dateFormat?: string;
    timeFormat?: '12h' | '24h';
    calendarFormat?: 'Gregorian' | 'Bengali + Gregorian';
    weekStartDay?: 'Saturday' | 'Sunday' | 'Monday';
    numberFormat?: 'intl' | 'south_asian';
    decimalSeparator?: '.' | ',';
    thousandsSeparator?: ',' | '.' | ' ';
    currencyCode?: string;
    currencySymbol?: string;
    currencyPosition?: 'before' | 'after';
    measurementUnit?: 'cm/kg' | 'inch/lb';
    country?: string;
    region?: string;
    locale?: string;
  };
  maintenanceConfig?: {
    websiteMaintenance?: boolean;
    adminMaintenance?: boolean;
    systemMaintenance?: boolean;
    scheduledMaintenanceEnabled?: boolean;
    scheduledStart?: string;
    scheduledEnd?: string;
    maintenanceTitle?: string;
    maintenanceMessage?: string;
    maintenanceImage?: string;
    allowedAdminAccess?: boolean;
    allowedIps?: string;
    maintenanceHistory?: {
      id: string;
      action: string;
      status: 'Success' | 'Failed';
      actor: string;
      role: string;
      timestamp: string;
      details?: string;
    }[];
  };
  settingsUpdatedAt?: string;
  settingsUpdatedBy?: string;
  settingsAuditHistory?: {
    id: string;
    section: string;
    summary: string;
    updatedBy: string;
    role: string;
    timestamp: string;
  }[];
}

// 1. Showroom POS Transaction
export interface PosTransaction {
  id: string;
  date: string;
  cashier: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  items: { name: string; price: number; qty: number; size?: string; fabric?: string; stitching?: string }[];
  subtotal: number;
  discount: number;
  discountPercent?: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  paymentType: 'Cash' | 'bKash / Nagad' | 'Card';
  mfsProvider?: string;
  bankName?: string;
  transactionTrxId?: string;
  cardLast4?: string;
  notes?: string;
}

// 2. Pre-Order & Backorders
export interface PreOrder {
  id: number;
  storeId?: string;
  customer: string;
  phone: string;
  category?: string;
  productName: string;
  design?: string;
  size: string;
  bookingDate?: string;
  expectedDate: string;
  advancePaid: number;
  totalPrice: number;
  dueAmount?: number;
  status: 'Awaiting Stock' | 'Stock Received' | 'Ready to Dispatch' | 'Delivered';
  type: 'Showroom Preorder' | 'Website Preorder' | 'Page Preorder' | 'Online Preorder' | 'Manual Preorder';
  source?: 'Website' | 'Manual' | 'Showroom';
  dressFabric?: string;
  customerAddress?: string;
  createdBy?: string;
  convertedOrderId?: number;
  note?: string;
}

// Website Visitor Leads & Abandoned Cart Tracker
export interface WebsiteLead {
  id: number;
  name: string;
  phone: string;
  viewedDress: string;
  cartItems: { name: string; size: string; price: number }[];
  cartTotal: number;
  timestamp: string;
  activityType: 'Viewed Product' | 'Added to Cart' | 'Initiated Checkout';
  status: 'New Lead' | 'WhatsApp Contacted' | 'Converted to Order' | 'Dismissed';
  device?: string;
  notes?: string;
}

// 3. Returns & Refunds + Transactional Inventory Restock
export type ReturnWorkflowStatus =
  | 'Requested'
  | 'Under Review'
  | 'Parcel In Transit'
  | 'Parcel Received'
  | 'Completed'
  | 'Rejected';

export type ReturnProductCondition = 'Restock' | 'Damaged' | 'Quarantine';

export interface ReturnRequestItem {
  itemId: string;
  productId?: number;
  productCode: string;
  productName: string;
  category?: string;
  division: 'Dress' | 'Skincare' | 'Beauty Parlour';
  size?: string;
  orderedQty: number;
  returnQty: number;
  unitPrice: number;
  refundSubtotal: number;
  condition: ReturnProductCondition;
  stockProcessed?: boolean;
}

export interface ReturnRefund {
  id: number;
  returnRefId?: string;
  orderId: string;
  orderNumber?: string;
  customer: string;
  phone: string;
  productName: string;
  productCode?: string;
  quantity?: number;
  division?: 'Dress' | 'Skincare' | 'Beauty Parlour';
  items?: ReturnRequestItem[];
  refundAmount: number;
  refundMethod: 'bKash' | 'Nagad' | 'Bank' | 'Store Credit';
  reason: string;
  status: 'Pending' | 'Approved' | 'Refunded' | 'Rejected';
  workflowStatus?: ReturnWorkflowStatus;
  parcelStatus?: 'Awaiting Pickup' | 'In Transit' | 'Received' | 'Not Applicable';
  productCondition?: ReturnProductCondition;
  inventoryProcessed?: boolean;
  source?: 'Website' | 'Admin' | 'POS';
  approvedBy?: string;
  createdAt?: string;
  receivedAt?: string;
  acceptedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
}

export interface ReturnInventoryHistoryRecord {
  id: string;
  returnId: number;
  returnRefId: string;
  orderId: string;
  productId?: number;
  productName: string;
  productCode: string;
  category: string;
  inventoryType: 'Dress Inventory' | 'Skincare Inventory' | 'Beauty Parlour Service';
  returnQuantity: number;
  stockBefore: number;
  stockAdded: number;
  stockAfter: number;
  damagedAdded?: number;
  quarantineAdded?: number;
  productCondition: ReturnProductCondition;
  acceptedBy: string;
  acceptedAt: string;
}

// 4. Product Variants
export interface ProductVariant {
  id: number;
  productId: number;
  productName: string;
  color: string;
  size: string;
  sku: string;
  stock: number;
  priceModifier: number;
}

// 5. Product Bundles
export interface ProductBundle {
  id: number;
  name: string;
  bundlePrice: number;
  regularTotal: number;
  savings: number;
  includedProducts: string[];
  status: 'Active' | 'Inactive';
}

// 6. Stock Audit
export interface StockAuditRecord {
  id: number;
  date: string;
  productName: string;
  systemStock: number;
  physicalStock: number;
  difference: number;
  auditor: string;
  status: 'Balanced' | 'Discrepancy' | 'Adjusted';
  notes?: string;
}

// 7. Price History
export interface PriceChangeRecord {
  id: number;
  productId: number;
  productName: string;
  oldPrice: number;
  newPrice: number;
  changeDate: string;
  changedBy: string;
  reason: string;
}

// 8. COD Settlement
export type SettlementPaymentChannel = 'Bank' | 'bKash' | 'Nagad' | 'Rocket' | 'Cash' | 'Other';

export interface CodSettlement {
  id: number;
  settlementCode?: string;
  courierName: string;
  consignmentCount: number;
  totalCodDue: number;
  deliveryCharges?: number;
  returnCharges?: number;
  otherAdjustments?: number;
  netAmount?: number;
  totalReceived: number;
  pendingCod: number;
  difference?: number;
  settlementDate: string;
  referenceId: string;
  paymentChannel?: SettlementPaymentChannel;
  status: 'Full Settled' | 'Partial' | 'Pending';
  orderIds?: number[];
  reconciliationStatus?: 'Matched' | 'Unmatched' | 'Missing COD' | 'Excess COD' | 'Charge Mismatch' | 'Resolved';
  notes?: string;
  recordedBy?: string;
  auditHistory?: { timestamp: string; action: string; actor: string; note?: string }[];
}

// 9. Suppliers & Purchases
export interface Supplier {
  id: number;
  companyName: string;
  contactPerson: string;
  phone: string;
  category: 'Fabrics' | 'Zari & Accessories' | 'Packaging Bags' | 'Stitching Unit';
  address: string;
  totalPurchased: number;
  dueBalance: number;
}

export interface PurchaseOrder {
  id: number;
  supplierId: number;
  supplierName: string;
  invoiceNo: string;
  date: string;
  itemName: string;
  quantity: number;
  totalCost: number;
  paidAmount: number;
  dueAmount: number;
  status: 'Received' | 'In Transit' | 'Ordered';
}

// 10. Multi-Store & Warehouses
export interface Warehouse {
  id: number;
  name: string;
  type: 'Central Hub' | 'Showroom Outlet' | 'Sorting Warehouse';
  manager: string;
  phone: string;
  location: string;
  totalItemStock: number;
  status: 'Active' | 'Maintenance';
}

// 11. Expense Manager
export type BusinessCategoryScope = 'All' | 'Dress' | 'Skincare' | 'Beauty Parlour';

export interface ExpenseRecord {
  id: number;
  storeId?: string;
  date: string;
  category: 'Fabric & Sewing' | 'Showroom Rent' | 'Staff Salary' | 'Facebook Ads' | 'Packaging' | 'Utility & Tea' | string;
  categoryId?: string;
  businessCategory?: BusinessCategoryScope;
  accountId?: string;
  amount: number;
  paidTo: string;
  method: 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card';
  receiptNo?: string;
  attachmentUrl?: string;
  receiptFileName?: string;
  receiptDataUrl?: string;
  status?: 'Paid' | 'Pending';
  approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
  approvedBy?: string;
  approvalDate?: string;
  rejectionReason?: string;
  note?: string;
  createdBy?: string;
}

// 12. Payment Reconciliation
export interface ReconciliationRecord {
  id: number;
  date: string;
  channel: 'bKash Merchant' | 'Nagad Merchant' | 'Bank Deposit' | 'Courier COD Cash';
  gatewayRefTrx: string;
  systemOrderAmount: number;
  gatewayReceivedAmount: number;
  status: 'Matched' | 'Discrepancy' | 'Resolved';
  verifiedBy: string;
}

// 13. Customer CRM, Segments, Import & Fraud Checker
export type CustomerStatus = 'Active' | 'New' | 'Returning' | 'VIP' | 'Inactive' | 'Blocked';
export type CustomerSource = 'Website' | 'Showroom' | 'Showroom / POS' | 'Manual' | 'Admin Order' | 'Imported';

export interface CustomerStatusRuleConfig {
  newWithinDays?: number;
  returningMinOrders?: number;
  vipMinSpent?: number;
  vipMinOrders?: number;
  autoUpgradeVip?: boolean;
  autoAssignReturning?: boolean;
  returningMinDeliveredOrders?: number;
  autoAssignVip?: boolean;
  vipMinDeliveredOrders?: number;
  vipMinTotalSpend?: number;
  inactiveAfterDays: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CrmCustomer {
  id: number;
  customerCode?: string;
  name: string;
  phone: string;
  altPhone?: string;
  email?: string;
  profilePicture?: string;
  address: string;
  district?: string;
  city?: string;
  area?: string;
  postalCode?: string;
  customerType?: 'Regular' | 'VIP' | 'Wholesale' | 'Online' | 'POS';
  preferredCategory?: 'Dress' | 'Skincare' | 'Beauty Parlour';
  totalOrders: number;
  deliveredCount: number;
  cancelledCount: number;
  returnedCount?: number;
  totalSpent: number;
  fraudRiskScore: 'Safe' | 'Moderate' | 'High Risk / Fraud';
  riskLevel?: 'Low' | 'Medium' | 'High' | 'Critical';
  riskScore?: number;
  riskReviewedBy?: string;
  riskReviewedAt?: string;
  riskReviewNote?: string;
  tags: string[];
  groupIds?: string[];
  status?: CustomerStatus;
  statusOverridden?: boolean;
  source?: CustomerSource;
  isBlacklisted: boolean;
  archivedAt?: string;
  archivedBy?: string;
  registeredAt?: string;
  lastOrderDate?: string;
  birthday?: string;
  notes?: string;
  // External imported history kept strictly isolated from genuine ALVINA orders/sales
  externalOrdersCount?: number;
  externalTotalSpent?: number;
  externalLastOrderDate?: string;
  externalNotes?: string;
  importBatchId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SegmentConditionField =
  | 'total_orders'
  | 'delivered_orders'
  | 'cancelled_orders'
  | 'total_spend'
  | 'last_order_days_ago'
  | 'registration_days_ago'
  | 'customer_source'
  | 'customer_status'
  | 'purchased_category'
  | 'has_abandoned_cart'
  | 'totalOrders'
  | 'totalPurchaseAmount'
  | 'lastPurchaseDays'
  | 'registrationDate'
  | 'orderStatus'
  | 'customerSource'
  | 'customerGroup'
  | 'deliverySuccessRate'
  | 'cartActivity'
  | 'productCategory';

export type SegmentOperator = 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq' | 'contains' | 'in';

export interface SegmentCondition {
  id?: string;
  field: SegmentConditionField;
  operator: SegmentOperator;
  value: string | number | boolean;
}

export interface CustomerSegmentConditionGroup {
  id?: string;
  logic: 'AND' | 'OR';
  conditions: SegmentCondition[];
}

export interface CustomerSegmentRecord {
  id: string;
  storeId?: string;
  name: string;
  description?: string;
  segmentType?: 'Dynamic' | 'Manual';
  color?: string;
  icon?: string;
  status?: 'Active' | 'Inactive';
  manualMemberPhones?: string[];
  logic?: 'AND' | 'OR';
  matchMode?: 'ALL' | 'ANY';
  conditions: SegmentCondition[];
  conditionGroups?: CustomerSegmentConditionGroup[];
  includeImportedExternal?: boolean;
  isPreset?: boolean;
  createdAt: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface CustomerImportBatch {
  id: string;
  importCode?: string;
  importType?: 'New & Update' | 'New Customers Only' | 'Update Existing' | 'External History';
  fileName: string;
  fileType: 'csv' | 'xlsx';
  importedBy: string;
  importedAt: string;
  conflictMode: 'create_only' | 'skip_duplicates' | 'update_existing';
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  status: 'Completed' | 'Completed with Errors' | 'Partial' | 'Failed';
  errors?: (string | { rowIndex: number; phone?: string; reason: string })[];
  importedCustomerCodes?: string[];
  columnMapping?: Record<string, string>;
  rawRows?: Record<string, unknown>[];
  summaryNote?: string;
}

export interface CustomerRiskRule {
  id: string;
  name: string;
  metric: 'cancel_return_rate' | 'failed_deliveries' | 'cod_cancellations' | 'shared_phone_names' | 'high_value_cod';
  operator: 'gte' | 'gt' | 'eq';
  threshold: number;
  riskPoints: number;
  enabled: boolean;
  description?: string;
  createdAt?: string;
}

export interface CustomerRiskConfig {
  minOrdersForAutoFlag?: number;
  highRiskReturnRatePercent?: number;
  mediumRiskReturnRatePercent?: number;
  criticalRiskReturnRatePercent?: number;
  flagMultipleFailedDeliveriesCount?: number;
  flagDuplicatePhoneDiffNamesCount?: number;
  flagHighCodCancellationThreshold?: number;
  autoAdvanceFeeOnHighRisk?: boolean;
  mediumRiskCancellations?: number;
  highRiskCancellations?: number;
  criticalRiskCancellations?: number;
  highRiskFailedDeliveryRate?: number;
  mediumRiskFailedDeliveryRate?: number;
  repeatReturnThreshold?: number;
  flagSharedPhoneConflicts?: boolean;
  requireReasonForBlock?: boolean;
  customRules?: CustomerRiskRule[];
  updatedAt?: string;
  updatedBy?: string;
}

export interface CustomerRiskLogEntry {
  id: string;
  customerPhone: string;
  customerName: string;
  previousLevel?: 'Low' | 'Medium' | 'High' | 'Critical';
  newLevel?: 'Low' | 'Medium' | 'High' | 'Critical';
  previousRisk?: 'Low' | 'Medium' | 'High' | 'Critical';
  newRisk?: 'Low' | 'Medium' | 'High' | 'Critical';
  action: 'Flagged' | 'Reviewed' | 'Blocked' | 'Unblocked' | 'Note Added' | string;
  reason: string;
  reviewedBy?: string;
  reviewedAt?: string;
  performedBy?: string;
  timestamp?: string;
}

export interface CustomerActivityEvent {
  id: string;
  timestamp: string;
  type:
    | 'registration'
    | 'order'
    | 'payment'
    | 'courier'
    | 'exchange'
    | 'return'
    | 'review'
    | 'note'
    | 'support'
    | 'feedback'
    | 'cart'
    | 'address'
    | 'group'
    | 'risk';
  title: string;
  description: string;
  source?: string;
  actor?: string;
  referenceId?: string;
  amount?: number;
  status?: string;
  meta?: Record<string, unknown>;
}

// 14. Promo Codes & Discounts
export type CouponScope =
  | 'all'
  | 'first_order'
  | 'member_only'
  | 'birthday'
  | 'anniversary'
  | 'referral'
  | 'product'
  | 'category'
  | 'customer_specific'
  | 'group'
  | 'segment'
  | 'vip'
  | 'repeat_purchase';

export interface PromoCode {
  id: number;
  code: string;
  title?: string;
  description?: string;
  discountType: 'percentage' | 'fixed' | 'free_delivery';
  discountValue: number;
  maxDiscountAmount?: number;
  freeDelivery?: boolean;
  scope?: CouponScope;
  applicableProductIds?: number[];
  applicableCategories?: string[];
  allowedCustomerPhones?: string[];
  allowedMembershipTiers?: string[];
  customerGroupIds?: string[];
  allowedSegmentIds?: string[];
  minOrderValue: number;
  maxOrderAmount?: number;
  maxUsageLimit: number;
  perCustomerLimit?: number;
  usedCount: number;
  startDate?: string;
  expiryDate: string;
  scheduledAt?: string;
  isDraft?: boolean;
  status: 'Active' | 'Expired' | 'Disabled';
  usageHistory?: { orderId: number | string; customerPhone: string; discountApplied: number; usedAt: string }[];
}

// 15. Flash Sale Scheduler
export interface FlashSale {
  id: number;
  title: string;
  discountPercent: number;
  startTime: string;
  endTime: string;
  applicableCategory: string;
  status: 'Upcoming' | 'Live Now' | 'Ended';
}

// 16. Gift Cards & Store Credit
export interface GiftCard {
  id: number;
  code: string;
  customerName: string;
  customerPhone: string;
  balance: number;
  originalAmount: number;
  issuedDate: string;
  expiryDate: string;
  status: 'Active' | 'Redeemed' | 'Expired';
}

// 17. Loyalty Points
export interface LoyaltyAccount {
  id: number;
  customerName: string;
  customerPhone: string;
  points: number;
  tier: 'Silver' | 'Gold' | 'Platinum' | 'VIP';
  lifetimeEarned: number;
  lastUsedDate?: string;
}

// 18. Affiliates & Referrals
export interface AffiliatePartner {
  id: number;
  name: string;
  phone: string;
  affiliateCode: string;
  commissionRate: number; // e.g. 8%
  referredOrdersCount: number;
  totalSalesGenerated: number;
  earningsBalance: number;
  paidEarnings: number;
  status: 'Active' | 'Paused';
}

// 19. Marketing Campaigns (SMS, Email, WhatsApp & Multi-Channel Campaigns)
export type MarketingCampaignType =
  | 'Discount Campaigns'
  | 'Product Launch'
  | 'New Collection'
  | 'Seasonal Campaign'
  | 'Eid Campaign'
  | 'Flash Sale'
  | 'Clearance Campaign'
  | 'Bundle Campaign'
  | 'Free Delivery Campaign'
  | 'New Customer Campaign'
  | 'Customer Retention'
  | 'Win-back Campaign'
  | 'VIP Campaign';

export interface MarketingCampaign {
  id: number;
  name: string;
  campaignType?: MarketingCampaignType;
  objective?: string;
  description?: string;
  channel: 'WhatsApp' | 'SMS' | 'Email' | 'Website' | 'Multi-Channel';
  channels?: string[];
  targetAudience: 'All Customers' | 'Repeat Buyers' | 'Abandoned Cart' | 'Dhaka Customers' | string;
  audienceId?: string;
  productIds?: number[];
  categoryNames?: string[];
  promoCode?: string;
  landingPageSlug?: string;
  utmCampaign?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
  spend?: number;
  clicks?: number;
  reach?: number;
  assignedStaff?: string;
  archived?: boolean;
  messageTemplate: string;
  scheduledTime: string;
  sentCount: number;
  deliveredRate: string;
  status: 'Draft' | 'Scheduled' | 'Active' | 'Paused' | 'Completed' | 'Cancelled' | 'Sent';
}

// 20. Customer Support Tickets & Complaints
export interface SupportTicket {
  id: number;
  orderId?: string;
  customerName: string;
  customerPhone: string;
  issueType: 'Late Delivery' | 'Wrong Size' | 'Damaged Fabric' | 'Refund Request' | 'General Query';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  assignedTo: string;
  createdDate: string;
  notes: string;
}

// 21. Website Customer Feedback / Notes
export interface WebsiteCustomerFeedback {
  id: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  subject: string;
  message: string;
  rating?: number;
  status: 'New' | 'Reviewed' | 'Resolved';
  adminNote?: string;
  createdAt: string;
}

// 22. Pixel & Conversion Tracking
export interface TrackingPixel {
  id: number;
  platform: 'Facebook Meta Pixel' | 'Google Analytics 4' | 'TikTok Pixel' | 'Google Tag Manager' | string;
  pixelId: string;
  eventTracking: string[];
  status: 'Active' | 'Paused';
  fbPageName?: string;
  targetUrl?: string;
  channelType?: 'Website' | 'Landing Page' | 'Facebook Page' | 'Multiple';
  conversionsApiToken?: string;
  testEventCode?: string;
  lastVerified?: string;
}

// 23. Approval Workflow
export interface ApprovalRequest {
  id: number;
  requestType: 'High Discount' | 'Refund Approval' | 'Large Expense' | 'Manual Stock Adjustment';
  requestedBy: string;
  amountOrDetails: string;
  reason: string;
  requestDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  actionedBy?: string;
}

// 24. Audit Trail & Logs
export interface AuditLogEntry {
  id: number;
  timestamp: string;
  user: string;
  action: string;
  entity: string;
  details: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
  role?: string;
}

// 25. API & Webhooks
export interface ApiWebhook {
  id: number | string;
  name: string;
  service?: 'Steadfast Courier API' | 'Pathao Logistics API' | 'bKash Merchant Webhook' | 'SMS Gateway API' | string;
  endpointUrl: string;
  apiKeyOrSecret?: string;
  secretMasked?: string;
  events?: string[];
  authType?: 'HMAC-SHA256' | 'Bearer Token' | 'API Key Header' | 'None';
  enabled?: boolean;
  retryAttempts?: number;
  timeoutMs?: number;
  status: 'Connected' | 'Disconnected' | 'Error';
  lastTriggered?: string;
  lastStatusCode?: number;
  failureCount?: number;
  createdAt?: string;
  createdBy?: string;
}

// 26. Document Center
export interface DocumentFile {
  id: number;
  title: string;
  category: 'Invoice' | 'Supplier Receipt' | 'Chalan Slip' | 'Trade License' | 'Tax Document';
  date: string;
  fileSize: string;
  uploadedBy: string;
}

// ALVINA-WOMENS-COLLECTION Tree Structure (All 24 Collections)
export interface AlvinaCategoryNode {
  id: string;
  name: string;
  banglaName?: string;
  fabrics: {
    fabric: string;
    prints: string[];
  }[];
}

export type CollectionDestination =
  | 'website_home'
  | 'pos_quick_bar'
  | 'flash_sale'
  | 'whatsapp_catalog'
  | 'facebook_shop'
  | 'landing_page'
  | 'preorder_special'
  | 'discount_campaign';

export interface AlvinaCollectionRecord {
  id: string;
  name: string;
  banglaName: string;
  code: string;
  assignedProductCount: number;
  destinations: CollectionDestination[];
  status: 'Active' | 'Hidden';
  bannerImage: string;
  description: string;
}

export const ALVINA_CATALOG_STRUCTURE: AlvinaCategoryNode[] = [
  {
    id: '01-THREE-PIECE',
    name: 'Three-Piece (থ্রি-পিস)',
    banglaName: 'থ্রি-পিস কালেকশন',
    fabrics: [
      { fabric: 'Cotton', prints: ['Block-Print', 'Screen-Print', 'Digital-Print', 'Floral-Print', 'Embroidery', 'Plain'] },
      { fabric: 'Lawn', prints: ['Block-Print', 'Screen-Print', 'Digital-Print', 'Embroidery', 'Plain'] },
      { fabric: 'Khadi-Cotton', prints: ['Block-Print', 'Screen-Print', 'Embroidery', 'Plain'] },
      { fabric: 'Linen', prints: ['Block-Print', 'Embroidery', 'Plain'] },
      { fabric: 'Muslin', prints: ['Digital-Print', 'Embroidery', 'Zari Work'] },
      { fabric: 'Rayon-Viscose', prints: ['Digital-Print', 'Floral-Print', 'Plain'] },
      { fabric: 'Silk', prints: ['Katan Motif', 'Digital-Print', 'Plain'] },
      { fabric: 'Jacquard', prints: ['Woven Motif', 'Embroidery'] },
      { fabric: 'Chiffon', prints: ['Floral-Print', 'Embroidery'] },
      { fabric: 'Georgette', prints: ['Stone Work', 'Embroidery', 'Digital-Print'] },
    ],
  },
  {
    id: '02-KURTI-AND-KURTA',
    name: 'Kurti & Kurta (কুর্তি ও কুর্তা)',
    banglaName: 'কুর্তি ও কুর্তা',
    fabrics: [
      { fabric: 'Cotton', prints: ['Block-Print', 'Screen-Print', 'Digital-Print', 'Floral-Print', 'Embroidery', 'Plain'] },
      { fabric: 'Khadi-Cotton', prints: ['Handloom', 'Block-Print', 'Plain'] },
      { fabric: 'Lawn', prints: ['Digital-Print', 'Embroidery'] },
      { fabric: 'Linen', prints: ['A-Line', 'Straight', 'Short', 'Long'] },
      { fabric: 'Rayon', prints: ['Anarkali-Kurti', 'Angrakha-Kurti', 'Floral'] },
    ],
  },
  {
    id: '03-SAREE',
    name: 'Saree (শাড়ি)',
    banglaName: 'শাড়ি ও জামদানি',
    fabrics: [
      { fabric: 'Jamdani', prints: ['Dhakai Jamdani', 'Resham Jamdani', 'Full Zari'] },
      { fabric: 'Tangail', prints: ['Taant', 'Cotton Jamdani', 'Soft Weave'] },
      { fabric: 'Muslin', prints: ['Hand Paint', 'Digital Print', 'Aanchal Work'] },
      { fabric: 'Cotton', prints: ['Block-Print', 'Screen-Print', 'Digital-Print', 'Floral-Print'] },
      { fabric: 'Silk', prints: ['Katan', 'Banarasi', 'Organza', 'Chiffon', 'Georgette'] },
    ],
  },
  {
    id: '04-ANARKALI',
    name: 'Anarkali (আনারকলি গাউন)',
    banglaName: 'আনারকলি',
    fabrics: [
      { fabric: 'Cotton', prints: ['Block-Print', 'Floral', 'Plain'] },
      { fabric: 'Khadi', prints: ['Festive', 'Embroidery'] },
      { fabric: 'Lawn', prints: ['Screen-Print', 'Digital-Print'] },
      { fabric: 'Rayon', prints: ['Party-Wear', 'Heavy Flare'] },
    ],
  },
  {
    id: '05-ANGRAKHA',
    name: 'Angrakha (আংরাখা)',
    banglaName: 'আংরাখা প্যাটার্ন',
    fabrics: [
      { fabric: 'Cotton', prints: ['Block-Print', 'Screen-Print', 'Embroidery'] },
      { fabric: 'Khadi', prints: ['Tie-Up Cord', 'Embroidery'] },
      { fabric: 'Lawn', prints: ['Summer Special', 'Pastel Print'] },
    ],
  },
  {
    id: '06-KAMEEZ-AND-SALWAR',
    name: 'Kameez & Salwar (কামিজ ও সালোয়ার)',
    banglaName: 'কামিজ ও সালোয়ার',
    fabrics: [
      { fabric: 'Cotton', prints: ['Printed', 'Embroidered', 'Plain'] },
      { fabric: 'Lawn', prints: ['Printed', 'Cutwork'] },
      { fabric: 'Khadi', prints: ['Traditional Weave'] },
      { fabric: 'Linen', prints: ['Comfort Fit', 'Pastel'] },
      { fabric: 'Muslin', prints: ['Festive Luxury'] },
    ],
  },
  {
    id: '07-CO-ORD-SETS',
    name: 'Co-Ord Sets (কো-অর্ড সেট)',
    banglaName: 'কো-অর্ড সেট',
    fabrics: [
      { fabric: 'Cotton', prints: ['Modern Printed', 'Geometric', 'Embroidery'] },
      { fabric: 'Linen', prints: ['Minimalist Plain', 'Stripes'] },
      { fabric: 'Rayon', prints: ['Boutique Floral', 'Casual Lounge'] },
    ],
  },
  {
    id: '08-MAXI-AND-DRESS',
    name: 'Maxi & Dress (ম্যাক্সি ও ড্রেস)',
    banglaName: 'ম্যাক্সি ও ড্রেস',
    fabrics: [
      { fabric: 'Cotton', prints: ['Block-Print', 'Screen-Print', 'Digital-Print', 'Floral-Print'] },
      { fabric: 'Khadi', prints: ['A-Line Maxi', 'Tiered Dress'] },
      { fabric: 'Lawn', prints: ['Anarkali Dress', 'Angrakha Dress', 'Kaftan Dress'] },
    ],
  },
  {
    id: '09-TOPS-AND-SHIRTS',
    name: 'Tops & Shirts (টপস ও শার্ট)',
    banglaName: 'টপস ও শার্ট',
    fabrics: [
      { fabric: 'Cotton', prints: ['Casual Fit', 'Button-Down', 'Tunic'] },
      { fabric: 'Linen', prints: ['Summer Relaxed', 'Office Chic'] },
    ],
  },
  {
    id: '10-BOTTOM-WEAR',
    name: 'Bottom Wear (প্যান্ট, পালাজ্জো ও লেগিংস)',
    banglaName: 'বটম ওয়্যার ও পালাজ্জো',
    fabrics: [
      { fabric: 'Cotton', prints: ['Cigarette Pant', 'Culottes', 'Dhoti Pant', 'Plain'] },
      { fabric: 'Linen', prints: ['Wide Leg', 'Straight Cut'] },
      { fabric: 'Lycra/Spandex', prints: ['Leggings', 'Stretch Fit'] },
    ],
  },
  {
    id: '11-ABAYA-AND-MODEST-WEAR',
    name: 'Abaya & Modest Wear (বোরকা ও আবায়া)',
    banglaName: 'আবায়া ও বোরকা',
    fabrics: [
      { fabric: 'Dubai Cherry', prints: ['Front Open', 'Closed Flare', 'Stone Lace'] },
      { fabric: 'Nida Fabric', prints: ['Embroidered Cuff', 'Belted Modest'] },
      { fabric: 'Georgette', prints: ['Layered Cape', 'Pastel Flow'] },
    ],
  },
  {
    id: '12-HIJAB-ORNA-DUPATTA',
    name: 'Hijab, Orna & Dupatta (হিজাব ও ওড়না)',
    banglaName: 'হিজাব, ওড়না ও দোপাট্টা',
    fabrics: [
      { fabric: 'Chiffon', prints: ['Georgette Hijab', 'Printed Dupatta'] },
      { fabric: 'Cotton', prints: ['Block-Printed Orna', 'Handloom Cotton'] },
      { fabric: 'Silk/Organza', prints: ['Festive Cutwork Dupatta', 'Zari Lace'] },
    ],
  },
  {
    id: '13-PARTY-AND-BRIDAL-WEAR',
    name: 'Party & Bridal Wear (পার্টি ও ব্রাইডাল)',
    banglaName: 'পার্টি ও ব্রাইডাল ওয়্যার',
    fabrics: [
      { fabric: 'Raw Silk', prints: ['Zardosi Embroidery', 'Heavy Karchupi'] },
      { fabric: 'Net & Organza', prints: ['Sequin Work', 'Gown Flare'] },
      { fabric: 'Velvet', prints: ['Royal Winter Bridal', 'Hand Embroidered'] },
    ],
  },
  {
    id: '14-NIGHTWEAR',
    name: 'Nightwear (নাইটওয়্যার ও লাউঞ্জ)',
    banglaName: 'নাইটওয়্যার ও কমফোর্ট ড্রেস',
    fabrics: [
      { fabric: 'Pure Cotton', prints: ['Nighty', 'Pyjama Set', 'Printed Lounge'] },
      { fabric: 'Satin', prints: ['Robe', 'Slip Dress', 'Soft Lounge'] },
    ],
  },
  {
    id: '15-WESTERN-WEAR',
    name: 'Western Wear (ওয়েস্টার্ন ওয়্যার)',
    banglaName: 'ওয়েস্টার্ন পোশাক',
    fabrics: [
      { fabric: 'Denim', prints: ['Jacket', 'Denim Shirt', 'Jeans'] },
      { fabric: 'Cotton Blend', prints: ['Blazers', 'Formal Jumpsuits'] },
    ],
  },
  {
    id: '16-SUMMER-COLLECTION',
    name: 'Summer Collection (সামার কালেকশন)',
    banglaName: 'সামার স্পেশাল কালেকশন',
    fabrics: [
      { fabric: 'Voile Cotton', prints: ['Cool Breathable', 'Pastel Floral'] },
      { fabric: 'Lawn', prints: ['Airy Prints', 'Soft Block'] },
    ],
  },
  {
    id: '17-WINTER-COLLECTION',
    name: 'Winter Collection (উইন্টার কালেকশন)',
    banglaName: 'শীতকালীন উইন্টার কালেকশন',
    fabrics: [
      { fabric: 'Cashmere & Wool', prints: ['Pashmina Shawl', 'Cardigans', 'Sweaters'] },
      { fabric: 'Velvet', prints: ['Embossed Kurti', 'Winter Cape'] },
    ],
  },
  {
    id: '18-MATERNITY-WEAR',
    name: 'Maternity Wear (মেটারনিটি ড্রেস)',
    banglaName: 'মেটারনিটি ওয়্যার',
    fabrics: [
      { fabric: 'Stretch Cotton', prints: ['Nursing Friendly', 'Adjustable Flare'] },
      { fabric: 'Rayon', prints: ['Soft Maxi', 'Relaxed Fit'] },
    ],
  },
  {
    id: '19-SPORTSWEAR',
    name: 'Sportswear & Activewear (অ্যাক্টিভওয়্যার)',
    banglaName: 'স্পোর্টস ও অ্যাক্টিভ ওয়্যার',
    fabrics: [
      { fabric: 'Dry-Fit', prints: ['Gym T-Shirt', 'Joggers', 'Sports Hoodie'] },
      { fabric: 'Spandex', prints: ['Stretch Yoga Pant', 'Track Jacket'] },
    ],
  },
  {
    id: '20-BLOUSE-AND-PETTICOAT',
    name: 'Blouse & Petticoat (ব্লাউজ ও পেটিকোট)',
    banglaName: 'রেডিমেড ব্লাউজ ও পেটিকোট',
    fabrics: [
      { fabric: 'Brocade Silk', prints: ['Designer Back Neck', 'Padded Fit'] },
      { fabric: 'Cotton', prints: ['Regular Daily Wear', 'Shaper Petticoat'] },
    ],
  },
  {
    id: '21-BAGS-AND-ACCESSORIES',
    name: 'Bags & Accessories (ব্যাগ ও এক্সেসরিজ)',
    banglaName: 'ব্যাগ ও লাইফস্টাইল এক্সেসরিজ',
    fabrics: [
      { fabric: 'Jute-Cotton', prints: ['Tote Bag', 'Embroidery Potli'] },
      { fabric: 'Faux Leather', prints: ['Handbag', 'Clutch', 'Party Purse'] },
    ],
  },
  {
    id: '22-NEW-ARRIVALS',
    name: 'New Arrivals (নতুন আগমনী ড্রেস)',
    banglaName: 'নিউ অ্যারাইভালস কালেকশন',
    fabrics: [
      { fabric: 'All Fabrics', prints: ['Latest 2026 Season Drops', 'Trending Styles'] },
    ],
  },
  {
    id: '23-BEST-SELLERS',
    name: 'Best Sellers (হিট ও টপ রেটেড)',
    banglaName: 'বেস্ট সেলার্স ও টপ ট্রেন্ডিং',
    fabrics: [
      { fabric: 'All Fabrics', prints: ['Highest Customer Demand', 'Restocked Favorites'] },
    ],
  },
  {
    id: '24-SALE-AND-OFFERS',
    name: 'Sale & Offers (অফার ও ডিসকাউন্ট)',
    banglaName: 'সেল ও স্পেশাল অফার জোন',
    fabrics: [
      { fabric: 'All Fabrics', prints: ['Flash Clearance', 'Combo Deals', 'Flat 30% to 50% Off'] },
    ],
  },
];

// Type aliases & extended ERP entities
export type Customer = CrmCustomer;
export type CourierConfig = CourierService;

export interface Brand {
  id: string;
  name: string;
  origin?: string;
  logo?: string;
  description?: string;
  status: 'Active' | 'Inactive';
  createdAt?: string;
}

export interface PersonalDeliveryMan {
  id: string;
  name: string;
  phone: string;
  zone?: string;
  status: 'Active' | 'Inactive';
  showInAllOrders?: boolean;
  createdAt?: string;
}

export interface StockMovementRecord {
  id: string;
  date: string;
  productId: number;
  productName: string;
  sku: string;
  type: 'Order Deduction' | 'Stock Adjustment' | 'Purchase Received' | 'Transfer Out' | 'Transfer In' | 'Return Restock';
  quantityChange: number;
  previousStock: number;
  newStock: number;
  referenceId?: string;
  warehouseName?: string;
  note?: string;
  performedBy?: string;
}

export interface StockTransferRecord {
  id: string;
  date: string;
  transferMode: 'Office to Showroom' | 'Showroom to Office' | 'Showroom to Showroom' | 'Warehouse Transfer';
  fromLocation: string;
  toLocation: string;
  items: { productId: number; productName: string; sku: string; qty: number }[];
  status: 'Pending' | 'In Transit' | 'Completed';
  note?: string;
  createdBy?: string;
}

export interface AttendanceEntry {
  id: string;
  staffId?: number;
  employeeId?: string;
  staffName: string;
  staffPosition?: string;
  department?: string;
  role: string;
  date: string;
  timeIn: string;
  timeOut?: string;
  totalMinutes?: number;
  totalDurationLabel?: string;
  lateMinutes?: number;
  shiftName?: string;
  status: 'Present' | 'Late' | 'Half Day' | 'Absent' | 'Leave' | 'On Leave' | 'Holiday';
  note?: string;
  correctionNote?: string;
  approvedBy?: string;
}

export interface LeaveRequestRecord {
  id: string;
  staffId?: number;
  staffName: string;
  staffPosition?: string;
  department?: string;
  role: string;
  leaveType: 'Casual Leave' | 'Sick Leave' | 'Emergency' | 'Annual' | 'Unpaid' | 'Other';
  startDate: string;
  endDate: string;
  rejoiningDate?: string;
  days: number;
  reason: string;
  attachmentName?: string;
  attachmentDataUrl?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  approvedBy?: string;
  updatedAt?: string;
}

export interface PayrollRecord {
  id: string;
  staffId: number;
  employeeId?: string;
  staffName: string;
  department?: string;
  role: string;
  month: string;
  baseSalary: number;
  allowances?: number;
  overtimePay?: number;
  bonus: number;
  deduction: number;
  advanceAdjustment?: number;
  netPayable: number;
  status: 'Draft' | 'Pending Approval' | 'Approved' | 'Processing' | 'Pending' | 'Paid';
  approvedBy?: string;
  approvedAt?: string;
  paidAt?: string;
  paidBy?: string;
  paymentMethod?: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
  accountNumber?: string;
  accountId?: string;
  referenceNo?: string;
  notes?: string;
}

export interface ExternalApiToken {
  id: string;
  name: string;
  description?: string;
  token: string;
  tokenPrefix?: string;
  scopes: ('products:read' | 'orders:write' | 'orders:read' | 'inventory:read' | 'customers:read' | 'bookings:read' | 'webhooks:write' | string)[];
  scopeType?: 'Full Access' | 'Read Only' | 'Storefront' | 'Custom';
  status: 'Active' | 'Revoked' | 'Expired';
  expiresAt?: string;
  ipRestrictions?: string[];
  rateLimitPerMin?: number;
  rateLimitPerHour?: number;
  rateLimitPerDay?: number;
  createdBy?: string;
  createdAt: string;
  lastUsedAt?: string;
  usageCount?: number;
}

export type AdminThemeMode = 'white' | 'dark';

export type DashboardThemeId =
  | 'white'
  | 'dark'
  | 'alvina-neutral'
  | 'alvina-plum'
  | 'sapphire-night'
  | 'emerald-boutique'
  | 'obsidian-gold'
  | 'rose-daylight'
  | 'clean-white';

export interface ThemeSettings {
  themeId: DashboardThemeId;
  adminThemeMode?: AdminThemeMode;
  brandName: string;
  primaryAccent: string;
  surfaceBg: string;
  sidebarBg: string;
  headerBg: string;
  isLight: boolean;
}

export type AppearanceMode = 'light' | 'dark';
export type AppearancePresetId =
  | 'default'
  | 'classic'
  | 'ocean'
  | 'forest'
  | 'sunset'
  | 'dusk'
  | 'midnight';
export type AppearanceAccentId =
  | 'brand'
  | 'mono'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'rose'
  | 'orange'
  | 'amber'
  | 'green'
  | 'teal'
  | 'graphite'
  | 'custom';
export type AppearanceLightBgId = 'clean' | 'neutral' | 'warm' | 'cool';
export type AppearanceDarkBgId = 'dark' | 'dim' | 'black';
export type AppearanceTextSize = 'small' | 'default' | 'large' | 'xlarge';
export type AppearanceDensity = 'compact' | 'default' | 'roomy';
export type AppearanceCorners = 'square' | 'subtle' | 'default' | 'soft' | 'round';
export type AppearanceFont = 'default' | 'manrope' | 'system';

export interface AppearanceSettings {
  mode: AppearanceMode;
  preset: AppearancePresetId;
  accent: AppearanceAccentId;
  customAccentHex?: string;
  lightBg: AppearanceLightBgId;
  darkBg: AppearanceDarkBgId;
  textSize: AppearanceTextSize;
  density: AppearanceDensity;
  corners: AppearanceCorners;
  font: AppearanceFont;
  sidebarSectionLabels: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
}

export interface CashierSessionAdjustment {
  id: string;
  amount: number;
  reason: string;
  time: string;
  staffName: string;
}

export interface CashDepositRecord {
  id: string;
  amount: number;
  time: string;
  note: string;
  status?: 'Pending' | 'Approved' | 'Rejected';
  cashierName?: string;
  reference?: string;
  approvedBy?: string;
  approvalTime?: string;
}

export interface CashierSessionRecord {
  id: string;
  storeId?: string;
  staffName?: string;
  staffType?: 'Cashier' | 'Manager' | 'Others';
  cashierRole: string;
  shiftLabel: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  cashDeposits: CashDepositRecord[];
  adjustments?: CashierSessionAdjustment[];
  closingCash?: number;
  status: 'Open' | 'Closed';
  soldOrderIds: number[];
}

export interface CustomerSavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  district: string;
  area: string;
  address: string;
  isDefault?: boolean;
}

export interface CustomerNotificationPreferences {
  website: boolean;
  whatsapp: boolean;
  sms: boolean;
  email: boolean;
  marketingConsent: boolean;
}

export interface RegisteredWebCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  password?: string;
  address?: string;
  district?: string;
  area?: string;
  avatarUrl?: string;
  birthday?: string;
  weddingAnniversary?: string;
  savedAddresses?: CustomerSavedAddress[];
  wishlistProductIds?: number[];
  recentlyViewedProductIds?: number[];
  rewardPoints?: number;
  membershipTierId?: string;
  membershipExpiresAt?: string;
  otpVerified?: boolean;
  notificationPreferences?: CustomerNotificationPreferences;
  storeId?: string;
  createdAt: string;
  lastLoginAt?: string;
  lastActivityAt?: string;
  isVerified?: boolean;
  isAffiliate?: boolean;
  referralCode?: string;
}

export type CartStatusType =
  | 'Active Cart'
  | 'Abandoned Cart'
  | 'Converted to Order'
  | 'Cleared Cart'
  | 'Expired Cart';

export interface GuestCartSession {
  id: string;
  cartId?: string;
  sessionId: string;
  ipAddress: string;
  userAgent: string;
  browser: string;
  device: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAddress?: string;
  district?: string;
  area?: string;
  deliveryZone?: 'dhaka' | 'outside';
  paymentMethod?: string;
  note?: string;
  isCheckoutDraft?: boolean;
  items: { productId: number; name: string; sku?: string; size?: string; variation?: string; price: number; qty: number; image?: string }[];
  cartTotal: number;
  activityType: 'Added to Cart' | 'Updated Cart' | 'Initiated Checkout' | 'Converted' | 'Cleared' | 'Expired';
  cartStatus?: CartStatusType;
  recoveryStatus?: 'Not Sent' | 'WhatsApp Sent' | 'Coupon Sent' | 'Recovered';
  recoveryCouponCode?: string;
  lastRecoveryAt?: string;
  timestamp: string;
  updatedAt: string;
  relatedOrderId?: number;
  storeId?: string;
}

export interface CustomerNoteComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  internalOnly: true;
}

export interface CustomerNoteRecord {
  id: string;
  storeId?: string;
  customerId?: number;
  customerCode?: string;
  customerName: string;
  phone: string;
  customerDetails?: string;
  title?: string;
  noteType?: 'Internal' | 'Support' | 'Order' | 'Follow-up' | 'Important';
  priority?: 'Low' | 'Normal' | 'High' | 'Urgent';
  source?: 'Website' | 'Admin' | 'Staff' | 'Customer Feedback' | 'Customer Request' | 'Customer Complaint';
  status?: 'Open' | 'Resolved';
  date: string;
  followUpDate?: string;
  followUpStaff?: string;
  assignedTo?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  invoiceId?: string;
  tags: string[];
  note: string;
  isPinned?: boolean;
  internalComments?: CustomerNoteComment[];
  createdBy?: string;
  createdAt: string;
}

export interface CustomerGroupRecord {
  id: string;
  storeId?: string;
  name: string;
  description?: string;
  discountPercent?: number;
  color?: string;
  icon?: string;
  status?: 'Active' | 'Inactive';
  createdBy?: string;
  memberPhones: string[];
  createdAt: string;
}

export interface DiscountReferenceRecord {
  id: string;
  storeId?: string;
  title: string;
  referenceCode: string;
  referenceName: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  validFrom: string;
  validTo: string;
  note?: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface BankMfsAccount {
  id: string;
  storeId?: string;
  kind: 'Bank' | 'MFS';
  provider: string;
  accountTitle: string;
  accountNumber: string;
  branchOrType?: string;
  branchAddress?: string;
  routingNumber?: string;
  swiftCode?: string;
  logoUrl?: string;
  instructions?: string;
  showOnWebsite?: boolean;
  balance: number;
  status: 'Active' | 'Inactive';
  updatedAt?: string;
}

export interface SizeGuideEntry {
  id: string;
  storeId?: string;
  name?: string;
  title?: string;
  category: string;
  unit?: string;
  measurements?: { size: string; chest: string; waist: string; hip: string; length: string; note?: string }[];
  rows?: { size: string; chest: string; waist: string; hip: string; length: string; note?: string }[];
  showOnWebsite: boolean;
  note?: string;
  internalNotes?: string;
  updatedAt?: string;
}

export interface PromotionalBannerItem {
  id: string;
  storeId?: string;
  placement: 'header_offer' | 'discount_poster' | 'hero_banner' | 'page_offer';
  targetPage?: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  imageUrl: string;
  ctaLabel?: string;
  ctaLink?: string;
  discountText?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface NewsletterSubscriber {
  id: string;
  storeId?: string;
  email: string;
  name?: string;
  source: 'website' | 'landing';
  slug?: string;
  subscribedAt: string;
}

export interface ExternalConnectionConfig {
  id: string;
  name: string;
  platform: string;
  baseUrl: string;
  apiKey: string;
  secretKey?: string;
  storeId?: string;
  status: 'Connected' | 'Paused';
  lastSyncAt?: string;
}

export interface ApiRequestLogEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  statusCode: number;
  tokenName?: string;
  ipAddress?: string;
  summary: string;
  responseTimeMs?: number;
  integration?: string;
}

export interface ApiErrorLogEntry {
  id: string;
  timestamp: string;
  endpoint: string;
  statusCode: number;
  error: string;
  source?: string;
  resolved?: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
  notes?: string;
}

export interface IntegrationSyncLog {
  id: string;
  integrationName: string;
  integrationType: 'Courier' | 'Pixel' | 'External API' | 'Payment' | 'ERP Sync' | 'Webhook';
  source: string;
  destination: string;
  syncType:
    | 'Courier Tracking Sync'
    | 'Credential Test'
    | 'Pixel Event Test'
    | 'Order Ingestion'
    | 'Catalog Export'
    | 'ERP State Sync'
    | 'Webhook Delivery';
  startTime: string;
  completionTime?: string;
  recordsProcessed: number;
  recordsSuccessful: number;
  recordsFailed: number;
  status: 'Success' | 'Failed' | 'Pending' | 'Processing';
  errorMessage?: string;
  errorDetails?: string;
  retryPayload?: {
    kind: 'courier_refresh' | 'courier_test' | 'pixel_test' | 'external_products' | 'erp_ping';
    orderIds?: number[];
    courierName?: string;
    apiKey?: string;
    baseUrl?: string;
    platform?: string;
    pixelId?: string;
    token?: string;
  };
}

// Website Management Extended Domain Types
export interface ShopLookProductPin {
  productId: number;
  roleLabel: string; // e.g. Kurti, Pant, Dupatta, Serum
  xPercent: number;
  yPercent: number;
  defaultSize?: string;
}

export interface ShopLookItem {
  id: string;
  title: string;
  division: 'Dress' | 'Skincare' | 'Mixed';
  modelImage: string;
  description: string;
  bundlePrice: number;
  discountPercent: number;
  sizeOptions: string[];
  allowIndividualPurchase: boolean;
  sortOrder: number;
  status: 'Active' | 'Inactive';
  products: ShopLookProductPin[];
}

export interface ShopLookConfig {
  enabled: boolean;
  hideUnnecessaryPins: boolean;
  autoplay: boolean;
  autoplayIntervalMs: number;
  items: ShopLookItem[];
}

export interface WebsiteCollection {
  id: string;
  title: string;
  slug: string;
  division: 'Dress' | 'Skincare' | 'All';
  description: string;
  bannerImage: string;
  productIds: number[];
  sortOrder: number;
  featuredOnHomepage: boolean;
  status: 'Active' | 'Inactive';
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
}

export interface MembershipTier {
  id: string;
  name: string;
  badgeColor: string;
  minSpend: number;
  minOrders: number;
  skincareDiscountPercent: number;
  dressDiscountPercent: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryThreshold: number;
  earlyAccessHours: number;
  birthdayDiscountPercent: number;
  anniversaryDiscountPercent: number;
  pointsMultiplier: number;
  expiryDays: number;
  benefits: string[];
  memberOnlyOffersEnabled: boolean;
  status: 'Active' | 'Inactive';
}

export interface LoyaltyRuleConfig {
  enabled: boolean;
  earnPerAmount: number; // e.g. 1 point per 100 BDT
  pointsPerUnit: number;
  redeemValuePerPoint: number; // e.g. 1 BDT per point
  minPointsToRedeem: number;
  maxRedeemPercentOfOrder: number;
  pointsExpiryDays: number;
}

export type WebsiteOfferCampaignType =
  | 'Regular Public Offer'
  | 'Members-Only Offer'
  | 'Flash Sale'
  | 'Limited-Time Discount'
  | 'Percentage Discount'
  | 'Fixed Discount'
  | 'Buy One Get One'
  | 'Bundle Discount'
  | 'Dress Offer'
  | 'Skincare Offer'
  | 'Category Offer'
  | 'Product Offer'
  | 'Free Delivery Offer'
  | 'First-Order Discount'
  | 'Birthday Campaign'
  | 'Wedding Anniversary Campaign'
  | 'New-Member Offer'
  | 'Special Coupon Campaign'
  | 'Early Access Campaign';

export interface WebsiteOfferCampaign {
  id: string;
  name: string;
  type: WebsiteOfferCampaignType;
  bannerImage: string;
  description: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  discountType: 'percentage' | 'fixed' | 'free_delivery' | 'bogo';
  discountAmount: number;
  division?: 'All' | 'Dress' | 'Skincare';
  eligibleCategories: string[];
  eligibleProductIds: number[];
  minOrderValue: number;
  maxDiscount: number;
  requiresAccount: boolean;
  eligibleTiers: string[];
  couponCode?: string;
  usageLimit: number;
  perCustomerLimit: number;
  usedCount: number;
  status: 'Active' | 'Inactive' | 'Scheduled';
}

export interface DeliveryAreaRule {
  id: string;
  district: string;
  area: string;
  zone: 'Inside Dhaka' | 'Sub-Dhaka' | 'Outside Dhaka';
  charge: number;
  estimatedTime: string;
  restricted?: boolean;
  restrictionNote?: string;
}

export interface WebsiteDeliveryConfig {
  insideDhakaCharge: number;
  subDhakaCharge: number;
  outsideDhakaCharge: number;
  freeDeliveryThreshold: number;
  memberFreeDeliveryEnabled: boolean;
  estimatedInsideDhaka: string;
  estimatedOutsideDhaka: string;
  deliveryInstructions: string;
  areas: DeliveryAreaRule[];
}

export interface WebsitePaymentConfig {
  codEnabled: boolean;
  bkashEnabled: boolean;
  nagadEnabled: boolean;
  rocketEnabled: boolean;
  bankTransferEnabled: boolean;
  bkashNumber?: string;
  nagadNumber?: string;
  rocketNumber?: string;
  otpVerificationEnabled?: boolean;
  otpProviderConfigured?: boolean;
}

export interface AffiliateConfig {
  enabled: boolean;
  commissionType: 'percentage' | 'fixed';
  commissionValue: number;
  minOrderAmount: number;
  requireApproval: boolean;
  eligibleDivision: 'All' | 'Dress' | 'Skincare';
  eligibleCategories: string[];
  eligibleProductIds: number[];
}

export interface AffiliateCommissionRecord {
  id: string;
  affiliateCode: string;
  affiliateCustomerId: string;
  affiliateName: string;
  affiliatePhone: string;
  orderId: number;
  orderNumber?: string;
  orderAmount: number;
  commissionAmount: number;
  status: 'Pending' | 'Approved' | 'Paid' | 'Cancelled';
  createdAt: string;
  approvedAt?: string;
  paidAt?: string;
  cancellationReason?: string;
}

export interface AffiliatePayoutRecord {
  id: string;
  affiliatePhone: string;
  affiliateName: string;
  amount: number;
  method: 'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit';
  referenceId: string;
  paidAt: string;
  paidBy: string;
}

export type WebsiteSupportCategory =
  | 'Order Support'
  | 'Product Question'
  | 'Exchange / Return Inquiry'
  | 'Payment Inquiry'
  | 'Complaint'
  | 'Suggestion';

export interface WebsiteCustomerMessage {
  id: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  orderNumber?: string;
  category: WebsiteSupportCategory;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  assignedStaff?: string;
  subject: string;
  message: string;
  replies: { id: string; sender: 'Customer' | 'Staff'; senderName: string; text: string; createdAt: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteNotificationLog {
  id: string;
  customerPhone?: string;
  customerName?: string;
  eventType:
    | 'order_confirmation'
    | 'order_status'
    | 'payment_verification'
    | 'delivery_update'
    | 'coupon_available'
    | 'new_offer'
    | 'birthday_campaign'
    | 'anniversary_campaign'
    | 'back_in_stock'
    | 'wishlist_price_drop'
    | 'abandoned_cart'
    | 'membership_update'
    | 'referral_update'
    | 'beauty_booking'
    | 'beauty_reschedule'
    | 'beauty_cancel';
  channel: 'website' | 'whatsapp' | 'sms' | 'email';
  title: string;
  message: string;
  status: 'Delivered' | 'Queued' | 'Blocked (No Consent)' | 'External Provider Required';
  createdAt: string;
}

export interface WebsiteNotificationSettings {
  channels: { website: boolean; whatsapp: boolean; sms: boolean; email: boolean };
  requireMarketingConsent: boolean;
  triggers: Record<WebsiteNotificationLog['eventType'], boolean>;
}

export interface SearchQueryLog {
  id: string;
  query: string;
  divisionFilter: 'All' | 'Dress' | 'Skincare';
  resultCount: number;
  customerPhone?: string;
  timestamp: string;
}

export interface ProductDisplayConfig {
  showAvailableStock: boolean;
  showSoldCount: boolean;
  showWeeklySold: boolean;
  showRating: boolean;
  showReviewCount: boolean;
  showDiscountBadge: boolean;
  showTrendingBadge: boolean;
  showBestSellerBadge: boolean;
  showNewBadge: boolean;
  showLimitedStockWarning: boolean;
  limitedStockThreshold: number;
  showOutOfStockStatus: boolean;
}

export interface OperationalTaskItem {
  id: string;
  title: string;
  description?: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  deadline: string;
  status: 'Todo' | 'In Progress' | 'Completed';
  orderId?: number | string;
  orderNumber?: string;
  createdBy?: string;
  createdAt?: string;
}

// Marketing Module Extended Domain Types
export interface MarketingAutomationStep {
  id: string;
  stepType: 'Trigger' | 'Condition' | 'Wait' | 'Action' | 'Branch' | 'End';
  title: string;
  configSummary: string;
  waitHours?: number;
  conditionRule?: string;
  actionType?: string;
}

export interface MarketingAutomation {
  id: string;
  name: string;
  templateKey?: string;
  description?: string;
  triggerType:
    | 'Customer Signed Up'
    | 'First Order Placed'
    | 'Order Delivered'
    | 'Cart Abandoned'
    | 'Checkout Abandoned'
    | 'Customer Inactive'
    | 'Birthday Reached'
    | 'Anniversary Reached'
    | 'Joined VIP Tier'
    | 'Product Back in Stock';
  channel: 'Email' | 'SMS' | 'WhatsApp' | 'Notification' | 'Multi-Channel';
  audienceId?: string;
  promoCode?: string;
  steps: MarketingAutomationStep[];
  status: 'Active' | 'Draft' | 'Paused' | 'Failed';
  enteredCount: number;
  completedCount: number;
  inProgressCount: number;
  failedCount: number;
  lastTriggeredAt?: string;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingAudienceCondition {
  id: string;
  field:
    | 'orderCount'
    | 'totalSpent'
    | 'city'
    | 'lastOrderDays'
    | 'source'
    | 'customerGroup'
    | 'customerSegment'
    | 'newsletterSubscribed'
    | 'abandonedCart'
    | 'purchasedCategory';
  operator: 'gte' | 'lte' | 'eq' | 'contains';
  value: string;
}

export interface MarketingAudience {
  id: string;
  name: string;
  kind: 'Dynamic' | 'Saved' | 'Campaign';
  audienceType:
    | 'All Customers'
    | 'New Customers'
    | 'Repeat Customers'
    | 'VIP Customers'
    | 'High-Value Customers'
    | 'Cart Abandoners'
    | 'Inactive Customers'
    | 'Category Buyers'
    | 'Newsletter Subscribers'
    | 'Campaign Responders';
  description?: string;
  matchMode: 'ALL' | 'ANY';
  conditions: MarketingAudienceCondition[];
  linkedGroupId?: string;
  linkedSegmentId?: string;
  staticPhones?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface MarketingEmailCampaign {
  id: string;
  name: string;
  emailType:
    | 'Newsletter'
    | 'Product Launch'
    | 'New Collection'
    | 'Sale Announcement'
    | 'Flash Sale Email'
    | 'Promotional Email'
    | 'Win-Back Email'
    | 'VIP Exclusive Email'
    | 'Holiday / Eid Email'
    | 'Seasonal Lookbook';
  subject: string;
  previewText?: string;
  senderName: string;
  senderEmail: string;
  audienceId?: string;
  audienceLabel: string;
  promoCode?: string;
  featuredProductIds?: number[];
  htmlBody: string;
  status: 'Draft' | 'Scheduled' | 'Sent' | 'Failed';
  scheduledAt?: string;
  sentAt?: string;
  recipientCount: number;
  deliveredCount: number;
  openCount: number;
  clickCount: number;
  bounceCount: number;
  unsubscribeCount: number;
  attributedRevenue: number;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingFormField {
  id: string;
  key: 'name' | 'phone' | 'email' | 'custom';
  label: string;
  placeholder: string;
  required: boolean;
  enabled: boolean;
}

export interface MarketingForm {
  id: string;
  name: string;
  formType:
    | 'Newsletter Signup'
    | 'Popup Discount Form'
    | 'Welcome Offer Form'
    | 'Lead Capture Form'
    | 'Exit Intent Offer'
    | 'Eid / Sale Waitlist'
    | 'Pre-order Interest Form'
    | 'VIP Club Registration'
    | 'Back-in-Stock Notify Form';
  title: string;
  description: string;
  fields: MarketingFormField[];
  consentLabel: string;
  requireConsent: boolean;
  submitButtonText: string;
  successMessage: string;
  displayMode: 'Popup' | 'Inline' | 'Slide-in';
  displayPages: ('Homepage' | 'Product Page' | 'Category Page' | 'Landing Page')[];
  delaySeconds: number;
  triggerExitIntent: boolean;
  scrollTriggerPercent: number;
  deviceTarget: 'Both' | 'Desktop' | 'Mobile';
  promoCodeToReveal?: string;
  linkedAudienceId?: string;
  status: 'Active' | 'Draft' | 'Disabled';
  viewsCount: number;
  submissionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingChannelConnection {
  id: string;
  channelKey:
    | 'website_storefront'
    | 'landing_pages'
    | 'facebook'
    | 'instagram'
    | 'whatsapp'
    | 'sms'
    | 'email'
    | 'meta_pixel'
    | 'meta_capi'
    | 'google_ads'
    | 'ga4'
    | 'tiktok_pixel'
    | 'pinterest_catalog';
  name: string;
  category: 'Owned' | 'Messaging' | 'Social & Ads' | 'Tracking & Feeds';
  accountLabel?: string;
  accountIdOrPixel?: string;
  status: 'Connected' | 'Not Connected' | 'Integration Pending' | 'Paused';
  lastSyncAt?: string;
  notes?: string;
  logs?: { id: string; timestamp: string; event: string; outcome: 'OK' | 'Pending' | 'Error' }[];
}

export interface MarketingCalendarReminder {
  id: string;
  title: string;
  category: 'Campaign' | 'Promo Expiry' | 'Email' | 'Automation' | 'Holiday / Eid' | 'Team Task';
  startDate: string;
  endDate: string;
  assignedStaff?: string;
  channel?: string;
  reminderMinutesBefore?: number;
  notes?: string;
  status: 'Planned' | 'Active' | 'Completed';
}

export interface SavedMarketingReport {
  id: string;
  title: string;
  reportType: string;
  dateFrom: string;
  dateTo: string;
  channelFilter: string;
  campaignFilter: string;
  createdBy: string;
  createdAt: string;
  rowCount: number;
}

// 27. Payments & Finance Extended Types (Chart of Accounts, Journal Entries, Tax, Budget)
export type FinanceAccountCategory = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';

export interface FinanceAccountRecord {
  id: string;
  code: string;
  name: string;
  category: FinanceAccountCategory;
  subType: string;
  parentAccountId?: string;
  parentAccountName?: string;
  linkedBankMfsId?: string;
  normalBalance: 'Debit' | 'Credit';
  openingBalance: number;
  description?: string;
  status: 'Active' | 'Archived';
  isSystemDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceJournalLine {
  id: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  description?: string;
  debit: number;
  credit: number;
}

export interface FinanceJournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  reference?: string;
  sourceRefId?: string;
  memo: string;
  sourceType?: 'Manual' | 'Order' | 'Expense' | 'Income' | 'Transfer' | 'Refund' | 'Settlement' | 'Tax' | 'Adjustment' | 'Opening Balance' | 'Sales Entry';
  status: 'Draft' | 'Posted' | 'Reversed';
  lines: FinanceJournalLine[];
  totalDebit: number;
  totalCredit: number;
  createdBy: string;
  postedAt?: string;
  reversedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceTaxRule {
  id: string;
  name: string;
  taxCode: string;
  ratePercent: number;
  appliesTo: 'All Sales' | 'Website Orders' | 'Showroom POS' | 'Expenses' | 'Purchases';
  mode: 'Exclusive' | 'Inclusive';
  registrationBin?: string;
  status: 'Active' | 'Inactive';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceTaxRecord {
  id: string;
  period: string; // e.g. '2026-11'
  ruleId?: string;
  ruleName: string;
  ratePercent: number;
  taxableSales: number;
  taxCollected: number;
  inputTaxCredit: number;
  netPayable: number;
  challanRef?: string;
  filedAt?: string;
  status: 'Calculated' | 'Filed' | 'Paid';
  notes?: string;
  updatedAt: string;
}

export interface FinanceBudgetPlan {
  id: string;
  title: string;
  period: string; // e.g. '2026-11' or '2026' or 'All'
  periodType?: 'Monthly' | 'Yearly';
  businessCategory?: BusinessCategoryScope;
  budgetType: 'Expense Limit' | 'Revenue Target';
  category: ExpenseRecord['category'] | 'All Operating Expenses' | 'Sales Revenue';
  allocatedAmount: number;
  alertThresholdPercent: number;
  owner?: string;
  notes?: string;
  status: 'Active' | 'Closed';
  createdAt: string;
  updatedAt: string;
}

// 28. Staff & HR Extended Types (Recruitment, Onboarding, Training, Documents, Self Service, Offboarding)
export interface HrJobVacancy {
  id: string;
  title: string;
  department: string;
  targetRole: StaffMember['role'];
  openings: number;
  employmentType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Internship';
  location: string;
  salaryRange: string;
  description?: string;
  postedDate: string;
  closingDate?: string;
  status: 'Open' | 'On Hold' | 'Closed';
  createdAt: string;
  updatedAt: string;
}

export type HrCandidateStage =
  | 'Applied'
  | 'Screening'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Selected'
  | 'Rejected'
  | 'Hired';

export interface HrCandidate {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  name: string;
  phone: string;
  email: string;
  experienceYears: number;
  expectedSalary?: number;
  cvFileName?: string;
  cvDataUrl?: string;
  cvNote?: string;
  interviewDate?: string;
  interviewTime?: string;
  interviewMode?: 'In-Person' | 'Phone' | 'Video';
  interviewNote?: string;
  stage: HrCandidateStage;
  rejectionReason?: string;
  hiredStaffId?: number;
  appliedDate: string;
  updatedAt: string;
}

export interface HrOnboardingChecklistItem {
  id: string;
  label: string;
  category:
    | 'Joining'
    | 'Documents'
    | 'Training'
    | 'Account Setup'
    | 'Equipment'
    | 'Orientation'
    | 'Assignment';
  assignedTo?: string;
  completed: boolean;
  completedAt?: string;
}

export interface HrOnboardingRecord {
  id: string;
  staffId: number;
  staffName: string;
  department: string;
  assignedRole: StaffMember['role'];
  joiningDate: string;
  mentorName?: string;
  accountSetupCompleted: boolean;
  documentsVerified: boolean;
  trainingCompleted: boolean;
  checklist: HrOnboardingChecklistItem[];
  status: 'Pending' | 'In Progress' | 'Completed';
  notes?: string;
  updatedAt: string;
}

export interface HrTrainingEnrollment {
  staffId: number;
  staffName: string;
  staffRole: string;
  progressPercent: number;
  assessmentScore?: number;
  completionStatus: 'Assigned' | 'In Progress' | 'Completed';
  completedAt?: string;
}

export interface HrTrainingProgram {
  id: string;
  title: string;
  description?: string;
  category: 'Sales & Service' | 'ERP & POS' | 'Product & Fabric' | 'Safety & Policy' | 'Leadership';
  trainer: string;
  scheduleDate: string;
  scheduleTime?: string;
  duration?: string;
  cost?: number;
  mode: 'In-Person' | 'Online' | 'Workshop';
  materialsNote?: string;
  materialUrl?: string;
  enrollments: HrTrainingEnrollment[];
  status: 'Upcoming' | 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  createdAt: string;
  updatedAt: string;
}

export type HrDocumentCategory =
  | 'Identity Document'
  | 'Appointment Letter'
  | 'Contract'
  | 'CV/Resume'
  | 'Certificate'
  | 'Training Certificate'
  | 'Policy Document'
  | 'Staff ID'
  | 'Emergency Contact'
  | 'Salary Document'
  | 'Other';

export interface HrEmployeeDocument {
  id: string;
  staffId: number;
  staffName: string;
  category: HrDocumentCategory;
  title: string;
  description?: string;
  issueDate?: string;
  fileName?: string;
  fileDataUrl?: string;
  fileSizeLabel?: string;
  expiryDate?: string;
  visibility?: 'HR Only' | 'Employee Visible';
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyRelation?: string;
  notes?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface HrProfileUpdateRequest {
  id: string;
  staffId: number;
  staffName: string;
  field: 'phone' | 'email' | 'name' | 'other';
  currentValue: string;
  requestedValue: string;
  reason?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface HrStaffNotice {
  id: string;
  title: string;
  message: string;
  priority: 'Normal' | 'Important' | 'Urgent';
  audience: 'All Staff' | string;
  publishedBy: string;
  publishedAt: string;
}

export interface HrHolidayItem {
  id: string;
  title: string;
  date: string;
  type: 'Public Holiday' | 'Festival / Eid' | 'Company Off Day';
  notes?: string;
}

export interface HrOffboardingItemReturn {
  id: string;
  itemName: string;
  returned: boolean;
}

export interface HrOffboardingRecord {
  id: string;
  staffId: number;
  staffName: string;
  staffRole: string;
  department?: string;
  responsibleHr?: string;
  exitType: 'Resignation' | 'Termination' | 'End of Contract' | 'Mutual';
  noticeDate: string;
  exitDate: string;
  reason: string;
  exitInterviewDate?: string;
  exitInterviewNotes?: string;
  pendingSalary: number;
  outstandingDues: number;
  advanceSettlement: number;
  companyItems: HrOffboardingItemReturn[];
  clearanceChecklist?: { id: string; label: string; completed: boolean }[];
  accountAccessDisabled: boolean;
  exitDocumentsIssued: string[];
  status:
    | 'Initiated'
    | 'In Progress'
    | 'Pending Clearance'
    | 'Notice Period'
    | 'Exit Interview'
    | 'Settlement Pending'
    | 'Completed';
  updatedAt: string;
}

// =========================================================================
// ALVINA BEAUTY PARLOUR DOMAIN TYPES (Separated from Ecommerce Products/Orders)
// Strictly In-Parlour Services & Appointments Only
// =========================================================================

export interface BeautyParlourHeaderConfig {
  enabled: boolean;
  visibleOnDesktop: boolean;
  visibleOnTablet: boolean;
  visibleOnMobile: boolean;
  labelEn: string;
  labelBn: string;
  subtitleEn: string;
  subtitleBn: string;
  badgeEn: string;
  badgeBn: string;
  coverImage: string;
  routePath: string;
}

export interface BeautySubcategoryItem {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn?: string;
  descriptionBn?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface BeautyServiceCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  image: string;
  iconName?: string;
  isFeatured?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  isActive: boolean;
  sortOrder: number;
  subcategories: BeautySubcategoryItem[];
}

export type BeautyPricingMode = 'fixed' | 'starting_from' | 'consultation' | 'variable';

export interface BeautyPriceTier {
  id: string;
  labelEn: string;
  labelBn: string;
  price: number;
  originalPrice?: number;
  durationMinutes: number;
  staffId?: string;
}

export interface BeautyService {
  id: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  subcategoryId: string;
  subcategoryNameEn: string;
  subcategoryNameBn: string;
  nameEn: string;
  nameBn: string;
  shortDescEn: string;
  shortDescBn: string;
  fullDescEn: string;
  fullDescBn: string;
  images: string[];
  videoUrl?: string;
  benefitsEn: string[];
  benefitsBn: string[];
  procedureEn: string[];
  procedureBn: string[];
  prepInstructionsEn: string;
  prepInstructionsBn: string;
  aftercareEn: string;
  aftercareBn: string;
  suitableForEn: string;
  suitableForBn: string;
  importantNotesEn?: string;
  importantNotesBn?: string;
  durationMinutes: number;
  bufferMinutes: number;
  pricingMode: BeautyPricingMode;
  price: number;
  originalPrice?: number;
  priceTiers?: BeautyPriceTier[];
  addonIds: string[];
  eligibleStaffIds: string[];
  branchIds: string[];
  bookingMode: 'instant' | 'request';
  advancePaymentRequired: boolean;
  advanceAmountType: 'fixed' | 'percent';
  advanceAmountValue: number;
  isPopular?: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  isOffer?: boolean;
  offerBadgeEn?: string;
  offerBadgeBn?: string;
  isBridal?: boolean;
  status?: 'Active' | 'Draft' | 'Disabled';
  sortOrder?: number;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  bookingCount: number;
  relatedServiceIds: string[];
  seoTitle?: string;
  seoDescription?: string;
  seoImage?: string;
  createdAt: string;
}

export interface BeautyServiceAddon {
  id: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  price: number;
  durationMinutes: number;
  compatibleCategoryIds: string[];
  compatibleServiceIds: string[];
  isActive: boolean;
}

export interface BeautyPackage {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  taglineEn: string;
  taglineBn: string;
  descriptionEn: string;
  descriptionBn: string;
  image: string;
  includedServiceIds: string[];
  compatibleAddonIds: string[];
  regularPrice: number;
  packagePrice: number;
  totalDurationMinutes: number;
  bufferMinutes: number;
  branchIds: string[];
  bookingMode: 'instant' | 'request';
  advancePaymentRequired: boolean;
  advanceAmountValue: number;
  status?: 'Active' | 'Draft' | 'Expired';
  startDate?: string;
  endDate?: string;
  isFeatured?: boolean;
  isBridal?: boolean;
  isActive: boolean;
}

export interface BeautyWeeklyShift {
  day: number; // 0 = Sun ... 6 = Sat
  open: string; // HH:mm
  close: string; // HH:mm
  breakStart?: string;
  breakEnd?: string;
  off?: boolean;
}

export interface BeautySpecialist {
  id: string;
  hrStaffId?: number;
  nameEn: string;
  nameBn: string;
  designationEn: string;
  designationBn: string;
  roleTitle?: string;
  phone?: string;
  email?: string;
  photo: string;
  specializationsEn: string[];
  specializationsBn: string[];
  skillsEn: string[];
  skillsBn: string[];
  experienceYears: number;
  bioEn: string;
  bioBn: string;
  assignedServiceIds: string[];
  branchIds: string[];
  rating: number;
  reviewCount: number;
  portfolioImages: string[];
  workingHours: BeautyWeeklyShift[];
  unavailableDates: string[]; // YYYY-MM-DD
  holidays?: string[]; // YYYY-MM-DD
  availabilityStatus?: 'Available' | 'Busy' | 'On Leave';
  commissionPercent?: number;
  isBookingEnabled?: boolean;
  isActive: boolean;
}

export interface BeautySpecialHoursEntry {
  date: string; // YYYY-MM-DD
  open?: string;
  close?: string;
  closed: boolean;
  noteEn?: string;
  noteBn?: string;
}

export interface BeautyBlockedSlot {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  staffId?: string;
  reason?: string;
}

export interface BeautyBranch {
  id: string;
  nameEn: string;
  nameBn: string;
  code: string;
  addressEn: string;
  addressBn: string;
  areaEn: string;
  areaBn: string;
  city?: string;
  phone: string;
  whatsapp: string;
  mapUrl: string;
  descriptionEn?: string;
  descriptionBn?: string;
  images?: string[];
  availableServiceIds?: string[];
  assignedStaffIds?: string[];
  maxConcurrentBookings: number;
  openingHours: BeautyWeeklyShift[];
  holidays: string[]; // YYYY-MM-DD
  specialHours: BeautySpecialHoursEntry[];
  blockedSlots: BeautyBlockedSlot[];
  paymentSettings: {
    payAtParlourEnabled: boolean;
    cashEnabled: boolean;
    advancePaymentEnabled: boolean;
    fullPaymentEnabled: boolean;
    bkashEnabled: boolean;
    nagadEnabled: boolean;
    rocketEnabled: boolean;
    bankEnabled: boolean;
    onlineGatewayConnected: boolean;
  };
  rescheduleMinNoticeHours: number;
  cancelMinNoticeHours: number;
  cancellationFeePercent: number;
  depositRefundableBeforeHours: number;
  isActive: boolean;
}

export type BeautyBookingStatus =
  | 'Requested'
  | 'Confirmed'
  | 'Checked In'
  | 'In Progress'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled'
  | 'Rescheduled'
  | 'No Show';

export type BeautyBookingPaymentStatus =
  | 'Pending Payment'
  | 'Paid'
  | 'Partially Paid'
  | 'Refunded';

export interface BeautyBookingStatusHistory {
  id: string;
  previousStatus: BeautyBookingStatus | null;
  newStatus: BeautyBookingStatus;
  actor: string;
  actorRole: 'customer' | 'system' | 'staff';
  timestamp: string;
  reason?: string;
  notes?: string;
}

export interface BeautyBookingPaymentRecord {
  id: string;
  method: 'Pay at Parlour' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank';
  paymentOption: 'pay_at_parlour' | 'advance' | 'full';
  amount: number;
  referenceTrxId?: string;
  senderNumber?: string;
  bankName?: string;
  paidAt?: string;
  verified: boolean;
}

export interface BeautyBookingServiceSnapshot {
  serviceId: string;
  nameEn: string;
  nameBn: string;
  price: number;
  durationMinutes: number;
  tierLabelEn?: string;
  tierLabelBn?: string;
}

export interface BeautyBookingAddonSnapshot {
  addonId: string;
  nameEn: string;
  nameBn: string;
  price: number;
  durationMinutes: number;
}

export interface BeautyBooking {
  id: string;
  bookingNumber: string; // ALV-BK-00001
  bookingType: 'service' | 'package';
  serviceLocation: 'in_parlour'; // Strictly in-parlour only
  branchId: string;
  branchNameEn: string;
  branchNameBn: string;
  serviceIds: string[];
  serviceSnapshots: BeautyBookingServiceSnapshot[];
  packageId?: string;
  packageNameEn?: string;
  packageNameBn?: string;
  addonIds: string[];
  addonSnapshots: BeautyBookingAddonSnapshot[];
  staffSelectionType: 'preferred' | 'any_available';
  assignedStaffId?: string;
  assignedStaffNameEn?: string;
  assignedStaffNameBn?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  totalDurationMinutes: number;
  bufferMinutes: number;
  subtotal: number;
  addonTotal: number;
  discountAmount: number;
  couponCode?: string;
  totalAmount: number;
  advanceRequiredAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: BeautyBookingPaymentStatus;
  paymentRecords: BeautyBookingPaymentRecord[];
  bookingMode: 'instant' | 'request';
  status: BeautyBookingStatus;
  statusHistory: BeautyBookingStatusHistory[];
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  customerEmail?: string;
  specialNotes?: string;
  adminNote?: string;
  staffNote?: string;
  chairOrRoom?: string;
  source?: 'Website' | 'Admin' | 'Phone' | 'Walk-in';
  discountReason?: string;
  refundAmount?: number;
  cancellationReason?: string;
  cancelledAt?: string;
  refundStatus?: 'None' | 'Eligible Full Refund' | 'Partial After Fee' | 'Non-Refundable After Notice';
  rescheduledCount: number;
  createdAt: string;
  updatedAt: string;
}

export type BeautyGalleryCategory =
  | 'Salon Interior'
  | 'Services'
  | 'Treatments'
  | 'Makeup'
  | 'Bridal'
  | 'Hair'
  | 'Nails'
  | 'Before & After';

export interface BeautyGalleryItem {
  id: string;
  titleEn: string;
  titleBn: string;
  category: BeautyGalleryCategory;
  image: string;
  beforeImage?: string;
  afterImage?: string;
  serviceId?: string;
  captionEn: string;
  captionBn: string;
  isActive: boolean;
  sortOrder: number;
}

export interface BeautyFaqItem {
  id: string;
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BeautyHomepageSectionConfig {
  id: string;
  key:
    | 'hero'
    | 'categories'
    | 'popular_services'
    | 'featured_treatments'
    | 'packages'
    | 'special_offers'
    | 'bridal_services'
    | 'experts'
    | 'reviews'
    | 'before_after'
    | 'gallery'
    | 'about'
    | 'why_choose_us'
    | 'faq'
    | 'location_hours'
    | 'contact';
  titleEn: string;
  titleBn: string;
  isEnabled: boolean;
  sortOrder: number;
}

export interface BeautyParlourConfig {
  headerConfig: BeautyParlourHeaderConfig;
  parlourNameEn?: string;
  parlourNameBn?: string;
  logo?: string;
  phone?: string;
  email?: string;
  defaultBranchId?: string;
  heroBadgeEn: string;
  heroBadgeBn: string;
  heroTitleEn: string;
  heroTitleBn: string;
  heroSubtitleEn: string;
  heroSubtitleBn: string;
  heroImage: string;
  aboutTitleEn: string;
  aboutTitleBn: string;
  aboutBodyEn: string;
  aboutBodyBn: string;
  whyChooseUs: {
    id: string;
    titleEn: string;
    titleBn: string;
    descEn: string;
    descBn: string;
    icon: 'shield' | 'sparkles' | 'clock' | 'award';
  }[];
  homepageSections: BeautyHomepageSectionConfig[];
  faqs: BeautyFaqItem[];
  bookingPolicy?: {
    instantBookingEnabled: boolean;
    requestBookingEnabled: boolean;
    requireBookingApproval: boolean;
    defaultAdvanceType: 'fixed' | 'percent';
    defaultAdvanceValue: number;
    minAdvancePaymentAmount: number;
    slotDurationMinutes: number;
    bufferTimeMinutes: number;
    maxBookingsPerSlot: number;
    maxAdvanceBookingDays: number;
    minBookingNoticeHours: number;
    customerDailyBookingLimit: number;
    rescheduleAllowed: boolean;
    rescheduleMinNoticeHours: number;
    cancelAllowed: boolean;
    cancelMinNoticeHours: number;
    cancellationFeePercent: number;
    depositRefundableBeforeHours: number;
    noShowPolicyEn: string;
    noShowPolicyBn: string;
  };
  notificationSettings?: {
    onBookingCreated: boolean;
    onBookingConfirmed: boolean;
    onBookingCancelled: boolean;
    onBookingRescheduled: boolean;
    onBookingCompleted: boolean;
    onReviewSubmitted: boolean;
    channels: {
      website: boolean;
      sms: boolean;
      email: boolean;
      whatsapp: boolean;
    };
    reminder24hEnabled: boolean;
    reminder2hEnabled: boolean;
    customReminderHours?: number;
  };
  paymentSettings?: {
    payAtParlourEnabled: boolean;
    cashEnabled: boolean;
    advancePaymentEnabled: boolean;
    fullPaymentEnabled: boolean;
    bkashEnabled: boolean;
    nagadEnabled: boolean;
    rocketEnabled: boolean;
    bankEnabled: boolean;
    onlineGatewayEnabled: boolean;
  };
}

// =========================================================================
// EXTENDED PAYMENTS & FINANCE + STAFF & HR TYPES
// =========================================================================

export type FinanceMethodType =
  | 'Cash'
  | 'Bank Transfer'
  | 'bKash'
  | 'Nagad'
  | 'Rocket'
  | 'Upay'
  | 'Card'
  | 'SSLCommerz'
  | 'aamarPay'
  | 'Other';

export interface PaymentMethodConfig {
  id: string;
  name: string;
  type: FinanceMethodType;
  category: 'Cash' | 'Bank' | 'Mobile Banking' | 'Card' | 'Online Gateway' | 'Other';
  displayOrder?: number;
  enabled: boolean;
  showOnWebsiteCheckout: boolean;
  showOnPos: boolean;
  showOnManualOrder: boolean;
  linkedAccountId?: string;
  accountNumber?: string;
  accountTitle?: string;
  instructions?: string;
  feePercent?: number;
  sandboxMode?: boolean;
  hasGatewayCredentials?: boolean;
  maskedStoreId?: string;
  maskedApiKey?: string;
  lastTestStatus?: 'Not Tested' | 'Connected' | 'Failed';
  lastTestedAt?: string;
  updatedAt?: string;
}

export type FinancialTransactionType =
  | 'Sales Payment'
  | 'Purchase Payment'
  | 'Income'
  | 'Expense'
  | 'Refund'
  | 'Cash'
  | 'Bank'
  | 'Mobile Banking'
  | 'Account Transfer'
  | 'COD Settlement';

export interface FinancialTransactionRecord {
  id: string;
  transactionCode: string;
  date: string;
  type: FinancialTransactionType;
  businessCategory: BusinessCategoryScope;
  partyName: string;
  partyPhone?: string;
  referenceType?: 'Order' | 'Purchase' | 'Expense' | 'Income' | 'Refund' | 'Transfer' | 'Beauty Booking' | 'Advance' | 'Manual';
  referenceId?: string;
  orderId?: string;
  referenceNumber?: string;
  paymentMethod: string;
  accountId?: string;
  accountName?: string;
  amount: number;
  fee: number;
  netAmount: number;
  status: 'Completed' | 'Pending' | 'Failed' | 'Cancelled' | 'Reversed';
  trxId?: string;
  notes?: string;
  receiptName?: string;
  receiptUrl?: string;
  createdBy: string;
  createdAt: string;
  editedBy?: string;
  editedAt?: string;
  reversedAt?: string;
  reversedBy?: string;
}

export interface FinanceIncomeRecord {
  id: string;
  incomeCode: string;
  date: string;
  title: string;
  categoryId?: string;
  categoryName: string;
  businessCategory: BusinessCategoryScope;
  sourceParty: string;
  paymentMethod: string;
  accountId?: string;
  amount: number;
  referenceNo?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface FinanceCategoryRecord {
  id: string;
  name: string;
  kind: 'Income' | 'Expense';
  businessCategory: BusinessCategoryScope;
  description?: string;
  isDefault?: boolean;
  status: 'Active' | 'Archived';
  createdAt: string;
}

export interface FinancePayableRecord {
  id: string;
  billNumber: string;
  vendorType: 'Supplier' | 'Courier' | 'Operational' | 'Staff Salary' | 'Other';
  vendorName: string;
  vendorPhone?: string;
  businessCategory: BusinessCategoryScope;
  billDate: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  remainingDue: number;
  status: 'Unpaid' | 'Partial' | 'Paid' | 'Overdue';
  linkedPurchaseId?: number;
  invoiceAttachmentName?: string;
  invoiceAttachmentUrl?: string;
  notes?: string;
  paymentHistory: {
    id: string;
    date: string;
    amount: number;
    method: string;
    accountId?: string;
    reference?: string;
    recordedBy: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface FinanceReceivableRecord {
  id: string;
  invoiceNumber: string;
  customerType: 'Customer' | 'POS' | 'Courier COD' | 'Beauty Parlour' | 'Wholesale' | 'Other';
  partyName: string;
  partyPhone?: string;
  businessCategory: BusinessCategoryScope;
  invoiceDate: string;
  dueDate: string;
  totalAmount: number;
  receivedAmount: number;
  remainingDue: number;
  status: 'Unpaid' | 'Partial' | 'Paid' | 'Overdue';
  linkedOrderId?: number;
  linkedBookingId?: string;
  invoiceAttachmentName?: string;
  invoiceAttachmentUrl?: string;
  notes?: string;
  collectionHistory: {
    id: string;
    date: string;
    amount: number;
    method: string;
    accountId?: string;
    reference?: string;
    recordedBy: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface FinanceAdvanceRecord {
  id: string;
  advanceCode: string;
  date: string;
  partyType: 'Customer' | 'Supplier';
  partyName: string;
  partyPhone?: string;
  businessCategory: BusinessCategoryScope;
  totalAmount: number;
  adjustedAmount: number;
  refundedAmount: number;
  remainingBalance: number;
  paymentMethod: string;
  accountId?: string;
  referenceNo?: string;
  status: 'Active' | 'Partially Adjusted' | 'Adjusted' | 'Refunded';
  notes?: string;
  history: {
    id: string;
    date: string;
    action: 'Received' | 'Paid Out' | 'Adjusted' | 'Refunded';
    amount: number;
    reference?: string;
    note?: string;
    actor: string;
  }[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceCashMovement {
  id: string;
  date: string;
  type: 'Opening Balance' | 'Cash In' | 'Cash Out' | 'Bank Deposit' | 'Bank Withdrawal' | 'Daily Closing';
  businessCategory: BusinessCategoryScope;
  amount: number;
  counterparty?: string;
  bankAccountId?: string;
  referenceNo?: string;
  notes?: string;
  recordedBy: string;
  createdAt: string;
}

export interface FinanceAccountTransfer {
  id: string;
  transferCode: string;
  date: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  amount: number;
  fee: number;
  referenceNo?: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface FinanceReconciliationBatch {
  id: string;
  batchCode: string;
  date: string;
  channel: string;
  accountId?: string;
  fileName?: string;
  statementTotal: number;
  systemTotal: number;
  difference: number;
  matchedCount: number;
  unmatchedCount: number;
  status: 'Pending' | 'Partially Matched' | 'Reconciled' | 'Discrepancy';
  rows: {
    id: string;
    date: string;
    reference: string;
    description: string;
    statementAmount: number;
    systemAmount?: number;
    matchedTransactionId?: string;
    matchStatus: 'Matched' | 'Unmatched' | 'Discrepancy';
    note?: string;
  }[];
  reconciledBy: string;
  createdAt: string;
}

export interface HrCustomRoleRecord {
  id: string;
  name: string;
  description: string;
  baseRole: string;
  allowedModules: string[];
  allowedActions: string[];
  granularPermissions: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface HrPerformanceReview {
  id: string;
  staffId: number;
  employeeId?: string;
  staffName: string;
  department?: string;
  role: string;
  businessCategory?: BusinessCategoryScope;
  periodType: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly' | 'Custom';
  periodLabel: string;
  reviewerName: string;
  goalsScore: number; // 1-100
  kpiScore: number; // 1-100
  attendanceScore: number; // 1-100
  overallScore: number; // 1-100
  ratingLabel: 'Excellent' | 'Good' | 'Average' | 'Needs Improvement';
  goalsSummary: string;
  managerFeedback: string;
  employeeFeedback?: string;
  achievements?: string;
  improvementPlan?: string;
  status: 'Draft' | 'Submitted' | 'Approved';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HrActivityLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  targetStaffId?: number;
  targetStaffName?: string;
  actionType:
    | 'Staff Created'
    | 'Profile Updated'
    | 'Role Changed'
    | 'Permission Updated'
    | 'Staff Deactivated'
    | 'Staff Reactivated'
    | 'Password Reset'
    | 'Attendance Updated'
    | 'Leave Action'
    | 'Payroll Action'
    | 'Recruitment Action'
    | 'Document Action'
    | 'Performance Review'
    | 'Login Activity';
  details: string;
  reason?: string;
  ipAddress?: string;
}









// =========================================================================
// API & INTEGRATIONS MASTER DOMAIN TYPES
// =========================================================================

export type IntegrationCategory =
  | 'Fraud Checker'
  | 'SMS'
  | 'Courier'
  | 'Payment'
  | 'Meta'
  | 'Google'
  | 'TikTok'
  | 'WhatsApp'
  | 'Email'
  | 'Telegram'
  | 'Custom';

export type IntegrationAuthMethod =
  | 'API Key'
  | 'Bearer Token'
  | 'Basic Auth'
  | 'Custom Header'
  | 'OAuth2'
  | 'Custom Auth'
  | 'SMTP Auth';

export type IntegrationConnectionStatus =
  | 'Not Configured'
  | 'Connected'
  | 'Disconnected'
  | 'Failed'
  | 'Disabled'
  | 'Pending Setup';

export type IntegrationHealthStatus =
  | 'Healthy'
  | 'Warning'
  | 'Degraded'
  | 'Disconnected'
  | 'Error'
  | 'Disabled'
  | 'Unknown';

export interface IntegrationMaskedCredentials {
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  refreshToken?: string;
  username?: string;
  password?: string;
  verifyToken?: string;
  webhookSecret?: string;
}

export interface IntegrationProviderConnection {
  id: string;
  providerSlug: string;
  providerName: string;
  connectionName: string;
  category: IntegrationCategory;
  description: string;
  websiteUrl?: string;
  docsUrl?: string;
  logoText: string;
  logoColor: string;
  isCustom?: boolean;
  isBuiltIn?: boolean;
  enabled: boolean;
  connectionStatus: IntegrationConnectionStatus;
  healthStatus: IntegrationHealthStatus;
  priority: number;
  priorityRole?: 'Primary' | 'Secondary' | 'Backup' | 'Standard';
  apiBaseUrl: string;
  apiEndpoint: string;
  httpMethod: 'GET' | 'POST' | 'PUT' | 'PATCH';
  authMethod: IntegrationAuthMethod;
  customAuthHeaderName?: string;
  requestHeaders?: Record<string, string>;
  requestParams?: Record<string, string>;
  requestBodyTemplate?: string;
  responseMapping?: Record<string, string>;
  phoneField?: string;
  phoneFormat?: 'local_01' | 'intl_880' | 'e164' | 'raw';
  countryCode?: string;
  messageField?: string;
  otpField?: string;
  timeoutMs: number;
  retryAttempts: number;
  retryDelayMs: number;
  rateLimitPerMin: number;
  apiVersion?: string;
  sandboxMode?: boolean;
  capabilities: string[];
  supportsBalanceApi?: boolean;
  supportsDeliveryReport?: boolean;
  requiredCredentialFields: ('apiKey' | 'apiSecret' | 'accessToken' | 'refreshToken' | 'username' | 'password' | 'verifyToken' | 'webhookSecret')[];
  smtpHost?: string;
  smtpPort?: number;
  smtpEncryption?: 'TLS' | 'SSL' | 'STARTTLS' | 'None';
  senderId?: string;
  senderNumber?: string;
  senderName?: string;
  senderEmail?: string;
  senderIdVerified?: boolean;
  merchantId?: string;
  storeId?: string;
  businessId?: string;
  pageId?: string;
  accountId?: string;
  pixelId?: string;
  measurementId?: string;
  containerId?: string;
  advertiserId?: string;
  phoneNumberId?: string;
  webhookUrl?: string;
  callbackUrl?: string;
  telegramChatId?: string;
  notifyOnWebsiteOrder?: boolean;
  permissionsGranted?: string[];
  maskedCredentials: IntegrationMaskedCredentials;
  hasCredentials: boolean;
  lastTestedAt?: string;
  lastSuccessfulRequestAt?: string;
  lastError?: string;
  lastResponseCode?: number;
  lastResponseTimeMs?: number;
  usageCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPasswordResetRequest {
  id: string;
  staffId?: number;
  staffName: string;
  staffEmail?: string;
  staffPhone?: string;
  staffRole: string;
  identifier: string;
  reason?: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Completed';
  requestedAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionNote?: string;
  completedAt?: string;
}

export interface ConnectionRoutingSettings {
  primaryFraudProviderId?: string;
  secondaryFraudProviderId?: string;
  backupFraudProviderId?: string;
  fraudAutoFallback: boolean;
  smsRouting: {
    otpPrimaryId?: string;
    otpBackupId?: string;
    transactionalPrimaryId?: string;
    transactionalBackupId?: string;
    orderPrimaryId?: string;
    deliveryPrimaryId?: string;
    customerNotifPrimaryId?: string;
    adminNotifPrimaryId?: string;
    autoFailover: boolean;
    retryFailedSms: boolean;
    retryLimit: number;
  };
  commonSettings: {
    defaultTimeoutMs: number;
    defaultRetryAttempts: number;
    defaultRetryDelayMs: number;
    healthCheckFrequencyMin: number;
    autoHealthCheckEnabled: boolean;
  };
}

export interface IntegrationConnectionLog {
  id: string;
  connectionId: string;
  providerName: string;
  integrationType: IntegrationCategory | 'Website' | 'API';
  activity:
    | 'Connection Created'
    | 'Connection Updated'
    | 'Connection Tested'
    | 'Connection Failed'
    | 'Connection Reconnected'
    | 'Connection Disconnected'
    | 'Credential Updated'
    | 'Provider Enabled'
    | 'Provider Disabled'
    | 'Balance Refreshed'
    | 'Test SMS Sent'
    | 'Fraud Check Tested';
  status: 'Success' | 'Failed' | 'Warning' | 'Info';
  responseCode?: number;
  responseTimeMs?: number;
  actor: string;
  details: string;
  error?: string;
  timestamp: string;
}

export type SmsTypeOption =
  | 'Customer OTP'
  | 'Account Registration OTP'
  | 'Mobile Verification'
  | 'Password Reset OTP'
  | 'Account Recovery OTP'
  | 'Order Confirmation'
  | 'Order Status Updates'
  | 'Shipment Notification'
  | 'Delivery Notification'
  | 'Payment Notification'
  | 'Refund Notification'
  | 'Beauty Parlour Booking Confirmation'
  | 'Appointment Reminder'
  | 'Admin Notifications'
  | 'Test SMS';

export interface SmsDeliveryLog {
  id: string;
  requestId: string;
  customerName?: string;
  mobileMasked: string;
  smsType: SmsTypeOption;
  providerId: string;
  providerName: string;
  messageSummary: string;
  sentAt: string;
  deliveredAt?: string;
  status: 'Queued' | 'Processing' | 'Submitted' | 'Sent' | 'Delivered' | 'Failed' | 'Rejected' | 'Expired' | 'Unknown';
  responseCode?: number;
  apiResponseSummary?: string;
  cost?: number;
  error?: string;
}

export interface SmsBalanceRecord {
  providerId: string;
  providerName: string;
  supported: boolean;
  currentBalance?: number;
  currency?: string;
  remainingCredits?: number;
  remainingSms?: number;
  smsCost?: number;
  lastCheckedAt: string;
  error?: string;
}

export interface WebsiteSectionSyncState {
  section: 'Dress' | 'Skincare' | 'Beauty Parlour';
  status: 'Active' | 'Paused' | 'Maintenance';
  dataSource: string;
  productSync?: boolean;
  categorySync?: boolean;
  brandSync?: boolean;
  ingredientsSync?: boolean;
  skinTypesSync?: boolean;
  servicesSync?: boolean;
  packagesSync?: boolean;
  bookingsSync?: boolean;
  staffSync?: boolean;
  branchesSync?: boolean;
  gallerySync?: boolean;
  bannerSync: boolean;
  contentSync: boolean;
  ordersCount?: number;
  bookingsCount?: number;
  stockCount?: number;
  lastUpdateAt?: string;
}

export interface WebsiteDiagnosticItem {
  id: string;
  testName:
    | 'Website Reachability'
    | 'DNS Check'
    | 'SSL Check'
    | 'API Reachability'
    | 'Authentication Check'
    | 'Permission Check'
    | 'Server Response'
    | 'API Compatibility'
    | 'Webhook Availability'
    | 'Sync Availability';
  status: 'Pass' | 'Warning' | 'Fail' | 'Skipped';
  responseCode?: number;
  responseTimeMs?: number;
  result: string;
  error?: string;
  recommendedFix?: string;
  testedAt: string;
}

export interface WebsiteConnectionLog {
  id: string;
  event: string;
  connectionName: string;
  section: 'Shared Website' | 'Dress' | 'Skincare' | 'Beauty Parlour';
  timestamp: string;
  status: 'Success' | 'Failed' | 'Warning';
  requestId: string;
  error?: string;
  details: string;
}

export interface WebsiteConnectionConfig {
  websiteName: string;
  websiteUrl: string;
  domain: string;
  websiteId: string;
  apiBaseUrl: string;
  apiVersion: string;
  connectionMethod: 'REST API + Shared Unified Server' | 'Headless Webhook Bridge' | 'Custom API Gateway';
  authMethod: IntegrationAuthMethod;
  connectionStatus: IntegrationConnectionStatus;
  environment: 'Production' | 'Staging';
  defaultCurrency: string;
  timezone: string;
  language: string;
  websiteIdentifier: string;
  applicationIdentifier: string;
  connectionMode: 'Integrated' | 'External Storefront' | 'Hybrid';
  hasCredentials: boolean;
  maskedCredentials: {
    apiKey?: string;
    apiSecret?: string;
    accessToken?: string;
    refreshToken?: string;
    webhookSecret?: string;
  };
  tokenExpiration?: string;
  tokenStatus: 'Active' | 'Expired' | 'Not Issued' | 'Revoked';
  lastConnectedAt?: string;
  lastConnectionTestAt?: string;
  syncPreferences: {
    productSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    categorySync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    stockSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    priceSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    orderSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    customerSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    reviewSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    bookingSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
    contentSync: { enabled: boolean; direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP'; autoSync: boolean; frequencyMin: number; lastSyncAt?: string };
  };
  rules: {
    allowedOperations: string[];
    apiPermissions: string[];
    dataAccessScope: 'All Business Sections' | 'Selected Sections';
    selectedBusinessSections: ('Dress' | 'Skincare' | 'Beauty Parlour')[];
    rateLimitPerMin: number;
    timeoutMs: number;
    retryAttempts: number;
  };
  security: {
    tokenRotationDays: number;
    ipRestrictionsEnabled: boolean;
    allowedIps: string[];
    rateLimitPerMin: number;
    requestSignatureRequired: boolean;
    sslVerificationEnabled: boolean;
    webhookSignatureVerificationEnabled: boolean;
    accessControls: {
      productAccess: boolean;
      orderAccess: boolean;
      customerAccess: boolean;
      inventoryAccess: boolean;
      paymentAccess: boolean;
      contentAccess: boolean;
      analyticsAccess: boolean;
    };
  };
  sections: {
    dress: WebsiteSectionSyncState;
    skincare: WebsiteSectionSyncState;
    beautyParlour: WebsiteSectionSyncState;
  };
  diagnostics: WebsiteDiagnosticItem[];
  logs: WebsiteConnectionLog[];
}

export type StoreSyncDataType = 'Products' | 'Categories' | 'Prices' | 'Stock' | 'Orders' | 'Customers' | 'Beauty Services' | 'Beauty Bookings' | 'All';

export interface StoreSyncConfig {
  autoSyncEnabled: boolean;
  paused: boolean;
  frequency: '5m' | '15m' | '30m' | 'hourly' | 'daily';
  scheduledTime?: string;
  direction: 'Two-Way' | 'ERP to Website' | 'Website to ERP';
  businessSections: ('Dress' | 'Skincare' | 'Beauty Parlour')[];
  enabledTypes: StoreSyncDataType[];
  lastSyncAt?: string;
  nextSyncAt?: string;
}

export interface StoreSyncRule {
  id: string;
  name: string;
  syncDirection: 'Two-Way' | 'ERP to Website' | 'Website to ERP';
  selectedBusinessSections: ('Dress' | 'Skincare' | 'Beauty Parlour')[];
  selectedCategories: string[];
  selectedProductIds: number[];
  selectedFields: string[];
  conflictResolution: 'ERP Wins' | 'Website Wins' | 'Latest Timestamp Wins' | 'Manual Review';
  duplicatePrevention: boolean;
  preventOversellingAtomicStock: boolean;
  stockReservationMinutes: number;
  keepBeautyBookingsSeparate: boolean;
  preventDoubleBooking: boolean;
  dataValidationStrict: boolean;
  retryAttempts: number;
  retryDelayMs: number;
  autoSyncRule: boolean;
  updatedAt: string;
}

export interface StoreSyncJob {
  id: string;
  syncType: StoreSyncDataType;
  businessSection: BusinessCategoryScope;
  source: 'Manual Trigger' | 'Auto Scheduler' | 'Webhook' | 'Retry Queue';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  totalRecords: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  status: 'Success' | 'Failed' | 'Pending' | 'Processing';
  triggeredBy: string;
  errorSummary?: string;
}

export interface StoreSyncFailedRecord {
  id: string;
  syncJobId: string;
  recordType: StoreSyncDataType;
  recordId: string;
  recordLabel: string;
  businessSection: BusinessCategoryScope;
  errorMessage: string;
  failedAt: string;
  retryCount: number;
  retryStatus: 'Pending Retry' | 'Retrying' | 'Resolved' | 'Failed Permanently';
}

export interface TrackingAnalyticsConfig {
  metaPixel: {
    enabled: boolean;
    pixelId: string;
    browserTracking: boolean;
    events: string[];
    sectionTagging: boolean;
    status: IntegrationConnectionStatus;
    lastEventAt?: string;
  };
  metaCapi: {
    enabled: boolean;
    pixelId: string;
    hasAccessToken: boolean;
    accessTokenMasked?: string;
    apiVersion: string;
    serverSideTracking: boolean;
    testEventCode?: string;
    events: string[];
    status: IntegrationConnectionStatus;
    lastEventAt?: string;
    lastError?: string;
  };
  tiktokPixel: {
    enabled: boolean;
    pixelId: string;
    browserTracking: boolean;
    events: string[];
    status: IntegrationConnectionStatus;
    lastEventAt?: string;
  };
  tiktokEventsApi: {
    enabled: boolean;
    pixelId: string;
    hasAccessToken: boolean;
    accessTokenMasked?: string;
    serverTracking: boolean;
    testEventCode?: string;
    status: IntegrationConnectionStatus;
    lastEventAt?: string;
    lastError?: string;
  };
  ga4: {
    enabled: boolean;
    measurementId: string;
    propertyId: string;
    ecommerceTracking: boolean;
    purchaseTracking: boolean;
    events: string[];
    status: IntegrationConnectionStatus;
    lastEventAt?: string;
  };
  gtm: {
    enabled: boolean;
    containerId: string;
    installedOnStorefront: boolean;
    tagVerified: boolean;
    status: IntegrationConnectionStatus;
    lastVerifiedAt?: string;
  };
  browserConsent: {
    consentModeEnabled: boolean;
    requireConsentBeforeTrack: boolean;
    defaultAdStorage: 'granted' | 'denied';
    defaultAnalyticsStorage: 'granted' | 'denied';
  };
  serverSide: {
    enabled: boolean;
    retryAttempts: number;
    retryQueueEnabled: boolean;
    hashCustomerPii: boolean;
  };
  deduplication: {
    dualChannelEnabled: boolean;
    requireEventIdMatch: boolean;
    dedupWindowMinutes: number;
  };
  confirmedPurchase: {
    fireOnOrderConfirmed: boolean;
    fireOnPaymentConfirmed: boolean;
    fireOnDeliveredOptional: boolean;
    excludeCancelledFraudDuplicate: boolean;
    preventDuplicatePurchaseEvents: boolean;
  };
}

export interface TrackingEventLog {
  id: string;
  eventId: string;
  eventName: string;
  platform: 'Meta Pixel' | 'Meta CAPI' | 'TikTok Pixel' | 'TikTok Events API' | 'GA4' | 'GTM';
  source: 'Browser' | 'Server' | 'Test Runner';
  businessSection: BusinessCategoryScope;
  orderId?: string;
  browserSent: boolean;
  serverSent: boolean;
  matchStatus: 'Matched' | 'Deduplicated' | 'Duplicate' | 'Missing Browser Event' | 'Missing Server Event' | 'Failed';
  deduplicated: boolean;
  deliveryStatus: 'Delivered' | 'Queued' | 'Failed' | 'Skipped';
  responseCode?: number;
  error?: string;
  retryCount: number;
  timestamp: string;
}

export type OtpUseCaseKey =
  | 'account_registration'
  | 'mobile_verification'
  | 'mobile_change'
  | 'password_reset'
  | 'account_recovery'
  | 'suspicious_login'
  | 'high_risk_order'
  | 'cod_verification'
  | 'repeat_failed_delivery';

export interface OrderSecuritySettings {
  fakeOrderShield: {
    enabled: boolean;
    detectionThreshold: number;
    checkDuplicateCustomers: boolean;
    checkUnverifiedCustomers: boolean;
    checkHighOrderFrequency: boolean;
    checkFailedDeliveryHistory: boolean;
    checkUnusualOrderValues: boolean;
    unusualOrderValueAmount: number;
    checkDuplicateProducts: boolean;
    checkSuspiciousIp: boolean;
    checkDeviceMatch: boolean;
    defaultAction: 'Warning' | 'Require OTP' | 'Manual Review' | 'Hold Order' | 'Block Order';
  };
  duplicatePrevention: {
    enabled: boolean;
    detectionWindowMinutes: number;
    checkSameMobile: boolean;
    checkSameProduct: boolean;
    checkSameCustomer: boolean;
    checkSameIp: boolean;
    checkSameDevice: boolean;
    checkSimilarDetails: boolean;
    neverBlockSharedIpSolely: boolean;
    action: 'Warning' | 'OTP Required' | 'Manual Review' | 'Block';
  };
  fraudCheck: {
    enabled: boolean;
    checkNewOrders: boolean;
    checkCodOrders: boolean;
    checkManualOrders: boolean;
    checkRepeatCustomers: boolean;
    checkHighValueOrders: boolean;
    highValueThreshold: number;
    selectedBusinessSections: ('Dress' | 'Skincare' | 'Beauty Parlour')[];
    primaryProviderId?: string;
    backupProviderId?: string;
    timeoutMs: number;
    retryAttempts: number;
    minimumHistoryCount: number;
    riskThreshold: number;
  };
  customerRiskThresholds: {
    lowMax: number;
    mediumMax: number;
    highMax: number;
    criticalMin: number;
  };
  otp: {
    enabled: boolean;
    length: 4 | 6;
    expirationSeconds: number;
    maxAttempts: number;
    resendLimit: number;
    resendCooldownSeconds: number;
    maxRequestsPerHour: number;
    primarySmsProviderId?: string;
    backupSmsProviderId?: string;
    autoFailover: boolean;
    useCases: Record<OtpUseCaseKey, boolean>;
  };
  manualReview: {
    autoQueueHighRisk: boolean;
    autoQueueDuplicates: boolean;
    autoQueueOtpFailed: boolean;
    holdOrderUntilApproved: boolean;
  };
  notifications: {
    notifySuspiciousOrder: boolean;
    notifyDuplicateOrder: boolean;
    notifyHighRiskOrder: boolean;
    notifyOtpFailure: boolean;
  };
}

export interface FraudCheckRecord {
  id: string;
  requestId: string;
  orderId?: number;
  orderNumber?: string;
  customerId?: number;
  customerName?: string;
  mobileMasked: string;
  mobileHash: string;
  providerId: string;
  providerName: string;
  totalParcels: number;
  totalOrders: number;
  delivered: number;
  cancelled: number;
  returned: number;
  failedDeliveries: number;
  successRate: number;
  failureRate: number;
  courierBreakdown: { courier: string; total: number; delivered: number; cancelled: number; returned: number }[];
  riskScore: number;
  riskLevel: 'New Customer / No Courier History' | 'Low' | 'Medium' | 'High' | 'Critical';
  warning?: string;
  dataAvailable: boolean;
  status: 'Success' | 'Failed' | 'Fallback Used';
  responseCode?: number;
  responseTimeMs?: number;
  error?: string;
  checkedBy: string;
  checkedAt: string;
}

export interface OtpVerificationRecord {
  id: string;
  customerId?: number;
  customerName?: string;
  mobileMasked: string;
  mobileHash: string;
  purpose: OtpUseCaseKey | string;
  providerId?: string;
  providerName?: string;
  smsRequestId?: string;
  attempts: number;
  maxAttempts: number;
  resendCount: number;
  otpStatus: 'Pending' | 'Sent' | 'Verified' | 'Expired' | 'Failed' | 'Blocked' | 'Delivery Failed';
  smsStatus: 'Queued' | 'Submitted' | 'Sent' | 'Delivered' | 'Failed' | 'Not Sent';
  error?: string;
  expiresAt: string;
  lastSentAt?: string;
  verifiedAt?: string;
  createdAt: string;
}

export interface SecurityBlockAllowRule {
  id: string;
  ruleCategory:
    | 'Blocked Mobile'
    | 'Blocked IP'
    | 'Blocked Device'
    | 'Blocked Customer'
    | 'Trusted Customer'
    | 'Allowed IP';
  blockType: 'Temporary' | 'Permanent' | 'Trusted';
  value: string;
  valueMasked?: string;
  reason: string;
  expiresAt?: string;
  status: 'Active' | 'Expired' | 'Removed';
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ManualReviewRecord {
  id: string;
  orderId: number;
  orderNumber: string;
  customerName: string;
  mobileMasked: string;
  businessSection: BusinessCategoryScope;
  fraudScore: number;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical' | 'New Customer / No Courier History';
  contributingFactors: { factor: string; points: number; detail: string }[];
  fraudCheckResult?: string;
  otpStatus: 'Not Required' | 'Pending' | 'Sent' | 'Verified' | 'Failed' | 'Blocked';
  reviewStatus: 'Pending Review' | 'On Hold' | 'Approved' | 'Rejected' | 'Verified';
  notes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface SecurityEventLog {
  id: string;
  event:
    | 'Fraud Check'
    | 'Duplicate Detection'
    | 'OTP Sent'
    | 'OTP Verified'
    | 'OTP Failure'
    | 'Suspicious Order'
    | 'Blocked Order'
    | 'Manual Review'
    | 'Security Rule Changes'
    | 'Block List Changes';
  customer?: string;
  orderNumber?: string;
  rule?: string;
  status: 'Success' | 'Flagged' | 'Blocked' | 'Failed' | 'Approved' | 'Rejected' | 'Updated';
  actor: string;
  details: string;
  timestamp: string;
}

export interface ApiKeyRecord {
  id: string;
  keyName: string;
  provider: string;
  keyMasked: string;
  keyPrefix: string;
  permissions: string[];
  expiresAt?: string;
  status: 'Active' | 'Revoked' | 'Expired';
  lastUsedAt?: string;
  usageCount: number;
  createdBy: string;
  createdAt: string;
}

export interface CallbackUrlRecord {
  id: string;
  callbackUrl: string;
  integrationName: string;
  authType: 'HMAC-SHA256' | 'Bearer Token' | 'Verify Token' | 'None';
  status: 'Active' | 'Paused' | 'Invalid';
  verified: boolean;
  allowedUrl: boolean;
  lastCallbackAt?: string;
  lastStatusCode?: number;
  createdBy: string;
  createdAt: string;
}

export interface WebhookDeliveryLog {
  id: string;
  webhookId: string;
  webhookName: string;
  event: string;
  destination: string;
  idempotencyKey: string;
  responseCode?: number;
  responseTimeMs?: number;
  attempts: number;
  status: 'Delivered' | 'Failed' | 'Retrying' | 'Resolved';
  error?: string;
  timestamp: string;
}

export interface ApiGatewaySettings {
  apiEnabled: boolean;
  currentVersion: string;
  availableVersions: string[];
  requireHttpsWebhooks: boolean;
  allowBearerAuth: boolean;
  allowApiKeyHeader: boolean;
  defaultRateLimitPerMin: number;
  defaultRateLimitPerHour: number;
  defaultRateLimitPerDay: number;
  ipRateLimitPerMin: number;
  defaultTimeoutMs: number;
  defaultRetryAttempts: number;
  allowedIps: string[];
  blockedIps: string[];
  endpointPermissions: {
    module: string;
    resource: string;
    url: string;
    methods: ('GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE')[];
    read: boolean;
    create: boolean;
    update: boolean;
    delete: boolean;
    scope: string;
    active: boolean;
  }[];
}

export interface BackupRecord {
  id: string;
  name: string;
  type: 'Full System' | 'Database Only' | 'Module Export' | 'Pre-Restore Safety' | 'Scheduled';
  scopeModules?: string[];
  format: 'AES-256-GCM Bundle' | 'JSON' | 'CSV' | 'Excel' | 'PDF Report';
  createdAt: string;
  createdBy: string;
  actorRole: string;
  durationMs: number;
  sizeBytes: number;
  sizeLabel: string;
  storageTarget: 'private_server' | 'aws_s3' | 'gcs' | 'azure_blob' | 'sftp' | 's3_compatible';
  storagePath?: string;
  encryptionStatus: 'AES-256-GCM' | 'Not Encrypted (Sanitized Export)';
  checksumSha256: string;
  verificationStatus: 'Verified' | 'Verification Failed' | 'Pending';
  backupStatus: 'Running' | 'Success' | 'Failed' | 'Verified' | 'Verification Failed' | 'Incomplete';
  retentionCategory: 'daily' | 'weekly' | 'monthly' | 'manual' | 'safety';
  pinned?: boolean;
  deletedFileAt?: string;
  errorDetails?: string;
  recordCounts?: Record<string, number>;
}

export interface BackupAuditLogEntry {
  id: string;
  userId: string;
  userName: string;
  role: string;
  action: string;
  timestamp: string;
  ipAddress: string;
  reason?: string;
  affectedRecords?: string;
  backupId?: string;
  restoreId?: string;
  operationStatus: 'Success' | 'Blocked' | 'Failed';
}

export interface SecuritySessionRecord {
  id: string;
  userId: string | number;
  userName: string;
  role: string;
  device: string;
  browser: string;
  ipAddress: string;
  location: string;
  loginTime: string;
  lastActivity: string;
  status: 'Active' | 'Revoked' | 'Expired';
  trusted?: boolean;
  isCurrent?: boolean;
}

export interface StorageTargetSummary {
  type: 'private_server' | 'aws_s3' | 'gcs' | 'azure_blob' | 'sftp' | 's3_compatible';
  label: string;
  endpointOrBucket?: string;
  region?: string;
  hasCredentials: boolean;
  maskedAccessKey?: string;
  enabled: boolean;
  lastTestedAt?: string;
  lastTestStatus?: 'Connected' | 'Failed';
}

export interface RestorePrecheckReport {
  backupId: string;
  compatible: boolean;
  checks: {
    name: string;
    passed: boolean;
    detail: string;
  }[];
  estimatedRecords: number;
  currentRecords: number;
  warningMessage: string;
}

export interface PrivacyRequestRecord {
  id: string;
  customerPhone: string;
  customerName: string;
  requestType: 'export' | 'anonymize';
  status: 'Completed' | 'Blocked';
  requestedBy: string;
  timestamp: string;
  details: string;
}

export interface ProductAttributeGroup {
  id: string;
  dbId?: number;
  name: string;
  code: string;
  type?: string;
  division?: string;
  values: string[];
  usageCount: number;
}

// ============================================================================
// CUSTOM DRESS PRODUCTION MANAGEMENT SYSTEM (§1 - §25)
// ============================================================================

export type CustomDressOrderSource = 'Facebook Page' | 'Website' | 'WhatsApp' | 'Manual';

export type CustomDressWorkflowStatus =
  | 'Draft'
  | 'Pending Production'
  | 'Assigned to Karigor'
  | 'Karigor In Progress'
  | 'Karigor Partially Received'
  | 'Karigor Completed'
  | 'Assigned to Tailor'
  | 'Tailoring In Progress'
  | 'Tailoring Partially Received'
  | 'Tailoring Completed'
  | 'Ready for QC'
  | 'QC Passed'
  | 'QC Partial Pass'
  | 'QC Failed'
  | 'Rework Required'
  | 'Ready for Billing'
  | 'Billed'
  | 'Ready to Ship'
  | 'Courier Booked'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export type CustomDressArtisanSpecialty = 'Handwork' | 'Embroidery' | 'Block' | 'Karchupi' | 'Aari' | 'Other';
export type CustomDressPaymentType = 'Per Piece';

export interface CustomDressDesign {
  id: string;
  designCode: string;
  designName: string;
  category: string;
  fabricType?: string;
  workType?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  availableSizes: string[];
  pantOptions: string[];
  defaultSellingPrice: number;
  defaultMaterialCost: number;
  defaultKarigorRate: number;
  defaultTailorRate: number;
  estimatedProductionDays: number;
  notes?: string;
  isActive: boolean;
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressOrderItem {
  id: string;
  customDressOrderId: string;
  designId?: string;
  designCode: string;
  designName: string;
  imageUrl?: string;
  quantity: number;
  dressSize: string;
  pantSize?: string;
  pantLength?: string;
  customMeasurements?: string;
  unitPrice: number;
  lineTotal: number;
  materialCostPerPiece: number;
  karigorRateSnapshot: number;
  tailorRateSnapshot: number;
  accessoriesCostPerPiece: number;
  otherCostPerPiece: number;
  karigorAssignedQty: number;
  karigorSentQty: number;
  karigorReceivedQty: number;
  karigorRejectedQty: number;
  karigorDamagedQty: number;
  tailorAssignedQty: number;
  tailorSentQty: number;
  tailorReceivedQty: number;
  tailorRejectedQty: number;
  tailorDamagedQty: number;
  qcApprovedQty: number;
  qcFailedQty: number;
  qcReworkQty: number;
  invoicedQty: number;
  status: CustomDressWorkflowStatus;
  karigorId?: string;
  karigorName?: string;
  tailorId?: string;
  tailorName?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressOrder {
  id: string;
  orderCode: string;
  serialNo: number;
  orderDate: string;
  orderSource: CustomDressOrderSource;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  normalizedPhone: string;
  customerAltPhone?: string;
  deliveryAddressId?: string;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryArea?: string;
  deliveryZone?: 'dhaka' | 'sub_dhaka' | 'outside';
  addressConfirmed: boolean;
  totalQuantity: number;
  subtotalAmount: number;
  discountAmount: number;
  advanceAmount: number;
  deliveryCharge: number;
  taxAmount: number;
  grandTotal: number;
  dueAmount: number;
  status: CustomDressWorkflowStatus;
  billingStatus: 'Pending Production' | 'Ready for Billing' | 'Partially Billed' | 'Billed';
  courierStatus: 'Not Booked' | 'Courier Booked' | 'Dispatched' | 'Delivered';
  latestInvoiceId?: string;
  latestInvoiceNumber?: string;
  linkedMainOrderId?: number;
  linkedMainOrderNumber?: string;
  courierName?: string;
  courierTrackingNumber?: string;
  courierConsignmentId?: string;
  expectedDeliveryDate?: string;
  specialNote?: string;
  importedFromSheet?: boolean;
  importBatchId?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  cancelledReason?: string;
  items: CustomDressOrderItem[];
}

export interface CustomDressKarigor {
  id: string;
  karigorCode: string;
  name: string;
  phone: string;
  address?: string;
  specialty: CustomDressArtisanSpecialty;
  paymentType: CustomDressPaymentType;
  defaultRatePerPiece: number;
  bkashNumber?: string;
  nagadNumber?: string;
  bankDetails?: string;
  status: 'Active' | 'Inactive';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressProductionReceiving {
  id: string;
  assignmentId: string;
  orderId: string;
  orderCode: string;
  orderItemId: string;
  karigorId: string;
  karigorName: string;
  designCode: string;
  receivedDate: string;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  reworkRequested: boolean;
  ratePerPiece: number;
  payableAmount: number;
  notes?: string;
  receivedBy: string;
  createdAt: string;
}

export interface CustomDressProductionAssignment {
  id: string;
  assignmentCode: string;
  orderId: string;
  orderCode: string;
  orderItemId: string;
  designCode: string;
  designName: string;
  customerName: string;
  karigorId: string;
  karigorName: string;
  assignedQuantity: number;
  sentQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  pendingQuantity: number;
  agreedRatePerPiece: number;
  payableEarned: number;
  assignedDate: string;
  sentDate?: string;
  expectedCompletionDate?: string;
  status: 'Assigned' | 'Work Sent' | 'Partially Received' | 'Completed' | 'Rework' | 'Cancelled';
  notes?: string;
  assignedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressKarigorPayment {
  id: string;
  paymentCode: string;
  karigorId: string;
  karigorName: string;
  paymentDate: string;
  periodLabel?: string;
  piecesCovered: number;
  amount: number;
  paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card';
  accountId?: string;
  referenceNo?: string;
  notes?: string;
  financeExpenseId?: number;
  financeTransactionId?: string;
  idempotencyKey?: string;
  recordedBy: string;
  createdAt: string;
}

export interface CustomDressTailor {
  id: string;
  tailorCode: string;
  name: string;
  phone: string;
  shopOrLocation?: string;
  specialty: string;
  paymentType: CustomDressPaymentType;
  defaultSewingRatePerPiece: number;
  bkashNumber?: string;
  nagadNumber?: string;
  bankDetails?: string;
  status: 'Active' | 'Inactive';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressTailorReceiving {
  id: string;
  assignmentId: string;
  orderId: string;
  orderCode: string;
  orderItemId: string;
  tailorId: string;
  tailorName: string;
  designCode: string;
  receivedDate: string;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  reworkRequested: boolean;
  ratePerPiece: number;
  payableAmount: number;
  notes?: string;
  receivedBy: string;
  createdAt: string;
}

export interface CustomDressTailorAssignment {
  id: string;
  assignmentCode: string;
  orderId: string;
  orderCode: string;
  orderItemId: string;
  designCode: string;
  designName: string;
  customerName: string;
  tailorId: string;
  tailorName: string;
  assignedQuantity: number;
  sentQuantity: number;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  damagedQuantity: number;
  pendingQuantity: number;
  agreedRatePerPiece: number;
  payableEarned: number;
  assignedDate: string;
  sentDate?: string;
  expectedCompletionDate?: string;
  status: 'Assigned' | 'Sent for Sewing' | 'Partially Received' | 'Completed' | 'Rework' | 'Cancelled';
  notes?: string;
  assignedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressTailorPayment {
  id: string;
  paymentCode: string;
  tailorId: string;
  tailorName: string;
  paymentDate: string;
  periodLabel?: string;
  piecesCovered: number;
  amount: number;
  paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card';
  accountId?: string;
  referenceNo?: string;
  notes?: string;
  financeExpenseId?: number;
  financeTransactionId?: string;
  idempotencyKey?: string;
  recordedBy: string;
  createdAt: string;
}

export interface CustomDressQualityChecklistState {
  correctDesign: boolean;
  correctDressSize: boolean;
  correctPant: boolean;
  correctQuantity: boolean;
  sewingQuality: boolean;
  stitchingQuality: boolean;
  finishing: boolean;
  fabricCondition: boolean;
  colorDesignMatch: boolean;
  accessories: boolean;
  overallCondition: boolean;
}

export interface CustomDressQualityCheck {
  id: string;
  qcCode: string;
  orderId: string;
  orderCode: string;
  orderItemId: string;
  designCode: string;
  designName: string;
  inspectedQuantity: number;
  approvedQuantity: number;
  failedQuantity: number;
  reworkQuantity: number;
  result: 'Pass' | 'Fail' | 'Partial Pass' | 'Send for Rework';
  reworkTarget?: 'None' | 'Karigor' | 'Tailor';
  checklist: CustomDressQualityChecklistState;
  evidenceImageUrl?: string;
  notes?: string;
  checkedBy: string;
  checkedAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface CustomDressCustomerAddress {
  id: string;
  customerId?: string;
  customerPhone: string;
  normalizedPhone: string;
  label: string;
  recipientName: string;
  recipientPhone: string;
  fullAddress: string;
  city?: string;
  area?: string;
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  postalCode?: string;
  isDefault: boolean;
  source: 'Manual Staff Entry' | 'Phone Lookup Reuse' | 'Order Confirmation';
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressInvoiceItemSnapshot {
  orderItemId: string;
  designCode: string;
  designName: string;
  dressSize: string;
  pantSize?: string;
  billedQuantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CustomDressInvoice {
  id: string;
  invoiceNumber: string;
  customDressOrderId: string;
  orderCode: string;
  linkedMainOrderId?: number;
  linkedMainOrderNumber?: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryCity?: string;
  deliveryArea?: string;
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  items: CustomDressInvoiceItemSnapshot[];
  totalBilledQuantity: number;
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  deliveryChargeOverridden: boolean;
  deliveryOverrideReason?: string;
  taxAmount: number;
  advancePaid: number;
  grandTotal: number;
  dueAmount: number;
  status: 'Draft' | 'Confirmed' | 'Courier Booked' | 'Dispatched' | 'Delivered' | 'Cancelled';
  courierName?: string;
  trackingNumber?: string;
  consignmentId?: string;
  notes?: string;
  idempotencyKey?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDressCostRecord {
  id: string;
  orderId: string;
  orderCode: string;
  orderItemId?: string;
  designCode: string;
  materialCost: number;
  karigorCost: number;
  tailorCost: number;
  accessoriesCost: number;
  otherDirectCost: number;
  totalDirectCost: number;
  sellingRevenue: number;
  grossMargin: number;
  notes?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CustomDressImportLog {
  id: string;
  batchCode: string;
  fileName: string;
  totalRows: number;
  importedCount: number;
  skippedCount: number;
  duplicateWarningsCount: number;
  errors: string[];
  importedBy: string;
  createdAt: string;
}

export interface CustomDressSettings {
  orderPrefix: string;
  nextOrderNumber: number;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  defaultKarigorRate: number;
  defaultTailorRate: number;
  defaultProductionDays: number;
  allowPartialProductionReceiving: boolean;
  allowPartialTailorReceiving: boolean;
  allowPartialPayment: boolean;
  allowDuplicatePhoneWarningOnly: boolean;
  requireQcPassBeforeBilling: boolean;
  requireManualAddressBeforeBilling: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CustomDressStateBundle {
  designs: CustomDressDesign[];
  orders: CustomDressOrder[];
  karigors: CustomDressKarigor[];
  productionAssignments: CustomDressProductionAssignment[];
  productionReceivings: CustomDressProductionReceiving[];
  karigorPayments: CustomDressKarigorPayment[];
  tailors: CustomDressTailor[];
  tailorAssignments: CustomDressTailorAssignment[];
  tailorReceivings: CustomDressTailorReceiving[];
  tailorPayments: CustomDressTailorPayment[];
  qualityChecks: CustomDressQualityCheck[];
  customerAddresses: CustomDressCustomerAddress[];
  invoices: CustomDressInvoice[];
  costRecords: CustomDressCostRecord[];
  importLogs: CustomDressImportLog[];
  settings: CustomDressSettings;
}

// =========================================================================
// PART A: ALVINA SHEET MANAGEMENT TYPES
// =========================================================================

export type SheetSyncStatus =
  | 'Connected'
  | 'Syncing'
  | 'Successful'
  | 'Failed'
  | 'Conflict'
  | 'Authorization Expired'
  | 'Disabled';

export type SheetPermissionAction =
  | 'view'
  | 'add'
  | 'edit'
  | 'delete'
  | 'import'
  | 'export'
  | 'manage_sync'
  | 'manage_settings'
  | 'manage_access';

export interface GoogleAccountRecord {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  scopes: string[];
  status: 'Connected' | 'Token Expired' | 'Disconnected';
  connectedBy: string;
  connectedAt: string;
  lastUsedAt?: string;
  lastError?: string;
}

export interface SpreadsheetColumnSchema {
  key: string;
  letter: string;
  label: string;
  type: 'image' | 'date' | 'text' | 'phone' | 'number' | 'select' | 'formula';
  widthPx: number;
  visible: boolean;
  required?: boolean;
  options?: string[];
}

export interface SheetRowRecord {
  id: string;
  rowNumber: number;
  externalRowIndex?: number;
  cells: Record<string, string | number>;
  linkedOrderId?: string;
  linkedOrderCode?: string;
  source: 'Dashboard' | 'Google Sheets' | 'Excel Import' | 'AI Order';
  syncStatus: 'Synced' | 'Pending Push' | 'Conflict' | 'Local Only';
  updatedBy: string;
  updatedAt: string;
}

export interface SpreadsheetWorksheet {
  id: string;
  spreadsheetId: string;
  sheetTabId?: number;
  title: string;
  dressCode?: string;
  isDressCodeTab: boolean;
  sortOrder: number;
  columns: SpreadsheetColumnSchema[];
  rows: SheetRowRecord[];
  lastSyncedAt?: string;
}

export interface ConnectedSpreadsheet {
  id: string;
  googleAccountId: string;
  googleAccountEmail: string;
  googleSpreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  isDefaultWorkspace: boolean;
  syncEnabled: boolean;
  syncMode: 'two_way' | 'sheet_to_dashboard' | 'dashboard_to_sheet';
  syncStatus: SheetSyncStatus;
  lastSyncedAt?: string;
  lastError?: string;
  ownerName?: string;
  worksheetCount: number;
  rowCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SheetPermissionRecord {
  id: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  staffId: string;
  staffName: string;
  staffRole: string;
  actions: SheetPermissionAction[];
  active: boolean;
  grantedBy: string;
  grantedAt: string;
  revokedBy?: string;
  revokedAt?: string;
}

export interface SheetRowMappingRecord {
  id: string;
  spreadsheetId: string;
  worksheetId: string;
  worksheetTitle: string;
  externalRowIndex: number;
  dashboardRowId: string;
  rowHash: string;
  lastSyncedAt: string;
}

export interface SheetConflictRecord {
  id: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  worksheetId: string;
  worksheetTitle: string;
  rowId: string;
  rowNumber: number;
  sheetVersion: Record<string, string | number>;
  dashboardVersion: Record<string, string | number>;
  conflictingFields: string[];
  status: 'Open' | 'Resolved' | 'Ignored';
  resolution?: 'keep_sheet' | 'keep_dashboard' | 'merge';
  resolvedBy?: string;
  resolvedAt?: string;
  detectedAt: string;
}

export interface SheetSyncHistoryRecord {
  id: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  googleAccountEmail: string;
  direction: 'Two-Way' | 'Sheet → Dashboard' | 'Dashboard → Sheet';
  trigger: 'Manual' | 'Scheduled' | 'AI Order' | 'Import';
  startedAt: string;
  completedAt: string;
  createdCount: number;
  updatedCount: number;
  deletedCount: number;
  conflictCount: number;
  errorCount: number;
  status: SheetSyncStatus;
  errorMessage?: string;
  actor: string;
}

export interface SheetManagementSettings {
  defaultGoogleAccountId?: string;
  defaultSyncMode: 'two_way' | 'sheet_to_dashboard' | 'dashboard_to_sheet';
  syncIntervalMinutes: 5 | 15 | 30 | 60;
  autoSyncEnabled: boolean;
  conflictPolicy: 'flag_for_review' | 'sheet_wins' | 'dashboard_wins';
  duplicatePhoneDetection: boolean;
  backupBeforeOverwrite: boolean;
  notifyOnSyncFailure: boolean;
  importImageHandling: 'preserve_url' | 'upload_data_url' | 'skip_invalid';
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY';
  currencySymbol: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface SheetManagementStateBundle {
  googleAccounts: GoogleAccountRecord[];
  spreadsheets: ConnectedSpreadsheet[];
  worksheets: SpreadsheetWorksheet[];
  permissions: SheetPermissionRecord[];
  syncHistories: SheetSyncHistoryRecord[];
  rowMappings: SheetRowMappingRecord[];
  conflicts: SheetConflictRecord[];
  settings: SheetManagementSettings;
}

// =========================================================================
// PART B: ALVINA AI ORDER TYPES
// =========================================================================

export interface AiOrderCustomerCandidate {
  customerId?: string;
  name: string;
  phone: string;
  normalizedPhone: string;
  address: string;
  area?: string;
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  totalPreviousOrders: number;
  nameMismatchWarning: boolean;
  source: 'CRM' | 'Saved Address' | 'Custom Dress Book';
}

export interface AiOrderDesignCandidate {
  id: string;
  source: 'Design Catalog' | 'Product Catalog' | 'Sheet Tab';
  code: string;
  name: string;
  imageUrl?: string;
  sellingPrice: number;
  karigorCost: number;
  tailorCost: number;
  sheetTabTitle?: string;
  matchScore: number;
}

export interface AiOrderParsedItem {
  dressNameOrCode: string;
  matchedDesignId?: string;
  matchedProductId?: number;
  matchedSheetTab?: string;
  quantity: number;
  size: string;
  pantSize?: string;
  unitPrice: number;
  notes?: string;
}

export interface AiOrderExtractionResult {
  customerName: string | null;
  customerPhone: string | null;
  normalizedPhone: string | null;
  deliveryAddress: string | null;
  area: string | null;
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  orderSource: 'Facebook Page' | 'Website' | 'WhatsApp' | 'Manual';
  items: AiOrderParsedItem[];
  discountAmount: number;
  advancePaid: number;
  deliveryChargeOverride: number | null;
  deliveryNote: string | null;
  uncertainFields: string[];
  missingFields: string[];
  confidenceScore: number;
  providerUsed: 'Gemini' | 'OpenAI' | 'Anthropic';
  modelUsed: string;
}

export interface AiOrderBillingBreakdown {
  subtotal: number;
  discountAmount: number;
  deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  deliveryCharge: number;
  taxAmount: number;
  grandTotal: number;
  advancePaid: number;
  dueAmount: number;
}

export interface AiOrderAuditLog {
  id: string;
  sessionId: string;
  action: 'ANALYZE' | 'CONFIRM_ORDER' | 'GENERATE_INVOICE' | 'DUPLICATE_BLOCKED' | 'SETTINGS_UPDATED';
  actor: string;
  details: string;
  createdAt: string;
}

export interface AiOrderSession {
  id: string;
  idempotencyKey: string;
  rawInputText: string;
  extraction: AiOrderExtractionResult;
  customerCandidates: AiOrderCustomerCandidate[];
  designCandidates: AiOrderDesignCandidate[];
  billing: AiOrderBillingBreakdown;
  status: 'Analyzed' | 'Order Confirmed' | 'Billed' | 'Failed';
  createdOrderId?: number;
  createdOrderNumber?: string;
  createdCustomDressOrderId?: string;
  createdCustomDressOrderCode?: string;
  createdSheetRowId?: string;
  createdSheetTab?: string;
  createdInvoiceId?: string;
  createdInvoiceNumber?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiOrderSettings {
  preferredProvider: 'gemini' | 'openai' | 'anthropic';
  autoCreateCustomerIfNotFound: boolean;
  autoGenerateBillOnConfirm: boolean;
  defaultDeliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
  defaultSize: string;
  syncToSheetWorkspaceOnConfirm: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export interface AiOrderStateBundle {
  sessions: AiOrderSession[];
  auditLogs: AiOrderAuditLog[];
  settings: AiOrderSettings;
  availableProviders: Array<{ id: 'gemini' | 'openai' | 'anthropic'; label: string; active: boolean }>;
}

// =============================================================================
// ALVINA ALL PRODUCT ANALYSIS & CENTRAL PRODUCT ("BOTH SYSTEM") TYPES
// =============================================================================

export type ProductLocationType = 'Dress' | 'Skincare' | 'Showroom' | 'Warehouse' | 'Branch' | 'Other';

export interface ProductLocationStockRecord {
  id: string;
  centralProductId: string;
  productId: number;
  locationId: string;
  locationName: string;
  locationType: ProductLocationType;
  variantKey?: string;
  color?: string;
  size?: string;
  locationSku?: string;
  openingStock: number;
  receivedStock: number;
  soldStock: number;
  reservedStock: number;
  damagedStock: number;
  returnedStock: number;
  quarantinedStock: number;
  inTransitStock: number;
  adjustedStock: number;
  currentStock: number;
  availableStock: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  lastReceivedDate?: string;
  batchNumber?: string;
  expiryDate?: string;
  lastUpdated: string;
}

export interface ProductLocationEntry {
  id: string;
  centralProductId: string;
  productId: number;
  locationId: string;
  locationName: string;
  locationType: ProductLocationType;
  locationSku?: string;
  variantKey?: string;
  notes?: string;
  status: 'Linked' | 'Unlinked';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DuplicateProductReview {
  id: string;
  matchType: 'Exact' | 'Possible' | 'Unlinked';
  confidenceScore: number;
  matchReasons: string[];
  primaryProductId: number;
  candidateProductId: number;
  candidateLocationId?: string;
  status: 'Pending' | 'Merged' | 'Linked' | 'Ignored';
  reviewedBy?: string;
  reviewedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface StockReconciliationRecord {
  id: string;
  locationId: string;
  locationName: string;
  productId: number;
  centralProductId: string;
  productName: string;
  sku: string;
  variantKey?: string;
  systemStock: number;
  physicalCount: number;
  difference: number;
  varianceType: 'Shortage' | 'Excess' | 'Balanced';
  reason: string;
  countedBy: string;
  verifiedBy?: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
  adjustmentRef?: string;
  notes?: string;
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  auditHistory: Array<{
    timestamp: string;
    action: string;
    actor: string;
    note?: string;
  }>;
}

export interface StockCountItem {
  id: string;
  productId: number;
  centralProductId: string;
  productName: string;
  sku: string;
  barcode?: string;
  variantKey?: string;
  systemStock: number;
  countedQty: number | null;
  difference: number;
  scanSource: 'Barcode' | 'Manual';
  countedBy?: string;
  countedAt?: string;
  notes?: string;
}

export interface StockCountSession {
  id: string;
  sessionCode: string;
  title: string;
  locationId: string;
  locationName: string;
  categoryFilter?: string;
  productRangeLabel?: string;
  assignedStaff: string;
  status: 'Draft' | 'In Progress' | 'Verification Pending' | 'Approved' | 'Rejected';
  items: StockCountItem[];
  adjustmentRef?: string;
  createdBy: string;
  createdAt: string;
  verifiedBy?: string;
  verifiedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
}

export interface ProductAuditEntry {
  id: string;
  action:
    | 'CREATE'
    | 'EDIT'
    | 'LINK_CENTRAL'
    | 'ADD_LOCATION_ENTRY'
    | 'RECEIVE'
    | 'TRANSFER_DISPATCH'
    | 'TRANSFER_RECEIVE'
    | 'ADJUST'
    | 'MERGE'
    | 'IGNORE_DUPLICATE'
    | 'SKU_BARCODE_CHANGE'
    | 'PRICE_CHANGE'
    | 'VARIANT_CHANGE'
    | 'STATUS_CHANGE'
    | 'RECONCILIATION_APPROVED'
    | 'STOCK_COUNT_APPROVED'
    | 'THRESHOLD_UPDATE';
  productId: number | string;
  centralProductId?: string;
  productName: string;
  locationId?: string;
  locationName?: string;
  oldValue?: string;
  newValue?: string;
  reason?: string;
  approvalRef?: string;
  performedBy: string;
  userRole: string;
  timestamp: string;
}

export interface ProductThresholdOverride {
  key: string; // `${productId}::${locationId}`
  productId: number;
  locationId: string;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  leadTimeDays: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface ProductAnalysisSettings {
  abcMetric: 'salesValue' | 'costValue' | 'profit' | 'units';
  abcCutoffs: { a: number; b: number };
  defaultMinStock: number;
  defaultMaxStock: number;
  defaultReorderPoint: number;
  defaultLeadTimeDays: number;
  fastMovingUnitsPer30d: number;
  slowMovingDays: number;
  nonMovingDays: number;
  expiryWarningDays: number;
  alertRecipients: string[];
  perProductThresholds: Record<string, ProductThresholdOverride>;
  updatedBy?: string;
  updatedAt?: string;
}

export interface HeroSettingsConfig {
  enabled: boolean;
  headline: string;
  description: string;
  ctaLabel: string;
  ctaLink: string;
  desktopImage: string;
  mobileImage: string;
  desktopHeightPx: number;
  mobileHeightPx: number;
  focalPoint: 'center' | 'top' | 'bottom';
  textAlign: 'left' | 'center' | 'right';
  showOverlayLinks: boolean;
  overlayLinks?: { label: string; action: 'discounts' | 'members' | 'dress' }[];
  startDate?: string;
  endDate?: string;
}

export interface DressCategoryGridConfig {
  enabled: boolean;
  heading: string;
  subheading?: string;
  cardSizePreset: 'small' | 'medium' | 'large' | 'custom';
  customWidthPx: number;
  customHeightPx: number;
  aspectRatio: '1:1' | '3:4' | '4:3';
  objectFit: 'cover' | 'contain';
  columns: 2 | 3 | 4 | 5 | 6;
  labelPosition: 'below' | 'overlay';
  cardStyle: 'minimal' | 'bordered' | 'elevated';
}

export interface WebsitePopupConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  offerText: string;
  imageUrl: string;
  ctaLabel: string;
  ctaLink: string;
  startDate?: string;
  endDate?: string;
  frequency: 'once_session' | 'once_day' | 'cooldown_hours';
  cooldownHours: number;
  deviceTarget: 'all' | 'desktop' | 'mobile';
}

export interface WebsiteInfoBlocksConfig {
  dress: { title: string; body: string };
  skincare: { title: string; body: string };
  beauty: { title: string; body: string };
}

export interface WebsiteBenefitItem {
  id: string;
  title: string;
  subtitle: string;
  icon: 'truck' | 'shield' | 'rotate' | 'sparkles' | 'check';
}

export interface SavedCustomerTryOnPhoto {
  id: string;
  customerId: string;
  productId: number;
  productName: string;
  resultImageDataUrl: string;
  createdAt: string;
  savedToAccount: boolean;
  consentConfirmed: boolean;
  expiresAt?: string;
}

export interface AiTryOnLogEntry {
  id: string;
  productId: number;
  productName: string;
  customerId?: string;
  status: 'Success' | 'Failed' | 'Blocked';
  latencyMs: number;
  model: string;
  errorMessage?: string;
  createdAt: string;
}

export interface AiTryOnMetrics {
  totalCalls: number;
  successCount: number;
  errorCount: number;
  estimatedCostUsd: number;
  dailyQuotaLimit: number;
  callsToday: number;
  quotaDate: string;
  lastCallAt?: string;
  lastError?: string;
}

export interface BeautyCalendarDayAvailability {
  date: string;
  status: 'Available' | 'Booked' | 'Partially Booked' | 'Closed' | 'Past';
  remainingSlots: number;
  totalSlots: number;
  reason?: string;
}
