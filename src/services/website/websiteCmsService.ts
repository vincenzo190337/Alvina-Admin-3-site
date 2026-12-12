import type {
  ContentPublishStatus,
  DressCategoryGridConfig,
  HeroSettingsConfig,
  HomepageSectionConfig,
  ProductDisplayConfig,
  WebsiteBenefitItem,
  WebsiteDeliveryConfig,
  WebsiteInfoBlocksConfig,
  WebsitePaymentConfig,
  WebsitePopupConfig,
} from '../../types.ts';
import {
  INITIAL_DELIVERY_CONFIG,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PRODUCT_DISPLAY_CONFIG,
} from '../../data/initialData.ts';

export interface DomainRecord {
  id: string;
  domain: string;
  isPrimary: boolean;
  isCanonical: boolean;
  status: 'Active' | 'Pending DNS' | 'Unverified';
  httpsEnabled: boolean;
  sslExpiry: string;
  verificationChecked: boolean;
  lastCheckedAt?: string;
}

export interface RedirectRule {
  id: string;
  fromPath: string;
  toPath: string;
  code: 301 | 302;
}

export interface WebsiteMenuItem {
  id: string;
  label: string;
  link: string;
  linkType: 'internal' | 'external';
  menuType: 'Main Menu' | 'Footer Menu' | 'Mobile Menu' | 'Category Menu';
  style: 'Link' | 'Dropdown' | 'Mega Menu';
  parentId?: string | null;
  sortOrder: number;
}

export interface WebsiteBanner {
  id: string;
  title: string;
  subtitle: string;
  buttonText: string;
  link: string;
  desktopImage: string;
  mobileImage: string;
  startDate: string;
  endDate: string;
  position: 'Hero Main' | 'Top Promo Strip' | 'Mid Collection' | 'Category Header';
  sortOrder: number;
  status: 'Published' | 'Draft' | 'Scheduled' | 'Disabled';
}

export interface WebsiteCmsPage {
  id: string;
  title: string;
  slug: string;
  type:
    | 'About Us'
    | 'Contact Us'
    | 'FAQ'
    | 'Delivery Information'
    | 'Return & Exchange Policy'
    | 'Privacy Policy'
    | 'Terms & Conditions'
    | 'Size Guide'
    | 'Custom Page';
  contentBn: string;
  contentEn: string;
  seoTitle: string;
  seoDescription: string;
  robots: 'index,follow' | 'noindex,nofollow';
  status: ContentPublishStatus;
  scheduledAt?: string;
  updatedAt: string;
}

export interface WebsitePublishingHistoryItem {
  id: string;
  page: string;
  version: string;
  editor: string;
  date: string;
  previousVersionSummary: string;
  publishedVersionSummary: string;
  snapshot: Partial<WebsiteCmsState>;
}

export interface WebsiteAssetItem {
  id: string;
  name: string;
  assetType: 'Image' | 'Logo' | 'Icon' | 'Banner' | 'Video' | 'Document' | 'Font';
  url: string;
  licenseNote?: string;
  uploadedAt: string;
}

export interface WebsiteCmsState {
  websiteStatus: 'Online' | 'Maintenance' | 'Draft';
  lastPublishedAt: string;
  domains: DomainRecord[];
  redirects: RedirectRule[];
  homepageStatus: 'Published' | 'Draft';
  homepageDraftSections: HomepageSectionConfig[];
  homepagePublishedSections: HomepageSectionConfig[];
  header: {
    logoUrl: string;
    brandTitle: string;
    announcementEnabled: boolean;
    announcementText: string;
    phone: string;
    email: string;
    stickyHeader: boolean;
    showSearch: boolean;
    showCartIcon: boolean;
    showAccountIcon: boolean;
    showDressButton?: boolean;
    showSkincareButton?: boolean;
    showWhatsAppIcon?: boolean;
    showMobileHeader: boolean;
    mobileMenuStyle: 'Drawer' | 'Full Screen';
    bgColor: string;
    textColor: string;
    accentColor: string;
  };
  heroSettings?: HeroSettingsConfig;
  dressCategoryGrid?: DressCategoryGridConfig;
  popupConfig?: WebsitePopupConfig;
  infoBlocks?: WebsiteInfoBlocksConfig;
  benefits?: WebsiteBenefitItem[];
  menus: WebsiteMenuItem[];
  banners: WebsiteBanner[];
  pages: WebsiteCmsPage[];
  categoryDesign: {
    bannerImage: string;
    bannerTitle: string;
    description: string;
    gridColumns: 2 | 3 | 4;
    enableSorting: boolean;
    sortOptions: string[];
    enableFilters: boolean;
    filters: { price: boolean; size: boolean; fabric: boolean; inStockOnly: boolean };
    categorySeoTitle: string;
    categorySeoDescription: string;
    featuredProductIds: number[];
  };
  productDesign: {
    galleryLayout: 'Left Thumbnails' | 'Bottom Thumbnails' | '2-Column Grid';
    showProductName: boolean;
    showPrice: boolean;
    showDiscount: boolean;
    showSizeSelector: boolean;
    showColorSelector: boolean;
    showStockStatus: boolean;
    showQuantity: boolean;
    showAddToCart: boolean;
    showBuyNow: boolean;
    showDeliveryInfo: boolean;
    showDescription: boolean;
    showSpecifications: boolean;
    showSizeGuide: boolean;
    showReviews: boolean;
    showRelatedProducts: boolean;
    showTrustInfo: boolean;
    trustBadgesText: string;
  };
  checkoutDesign: {
    cartLayout: 'Slide Drawer' | 'Dedicated Cart Page';
    checkoutLayout: '1-Page Fast COD' | '2-Column Split Checkout';
    showEmailField: boolean;
    showDeliveryNoteField: boolean;
    enableDeliveryAreaSelection: boolean;
    insideDhakaFee: number;
    subDhakaFee: number;
    outsideDhakaFee: number;
    freeDeliveryThreshold: number;
    paymentMethods: { cod: boolean; bkash: boolean; nagad: boolean; card: boolean };
    showCouponField: boolean;
    showReferralDiscount: boolean;
    referralDiscountPercent: number;
    showOrderSummary: boolean;
    requireTermsAgreement: boolean;
    termsText: string;
  };
  footer: {
    logoUrl: string;
    businessName: string;
    aboutShort: string;
    phone: string;
    email: string;
    address: string;
    facebookUrl: string;
    instagramUrl: string;
    youtubeUrl: string;
    tiktokUrl: string;
    whatsappUrl: string;
    whatsappNumber?: string;
    showNewsletter: boolean;
    newsletterHeading: string;
    copyrightText: string;
    paymentIcons: { cod: boolean; bkash: boolean; nagad: boolean; rocket: boolean; card: boolean; bank?: boolean };
  };
  seo: {
    globalTitle: string;
    globalDescription: string;
    globalKeywords?: string;
    canonicalBaseUrl: string;
    ogImage: string;
    robotsTxt: string;
    organizationName: string;
    organizationPhone: string;
    organizationLogo: string;
    structuredDataEnabled: boolean;
    sitemapEnabled?: boolean;
  };
  productDisplay?: ProductDisplayConfig;
  deliveryConfig?: WebsiteDeliveryConfig;
  paymentConfig?: WebsitePaymentConfig;
  siteAssets: WebsiteAssetItem[];
  history: WebsitePublishingHistoryItem[];
}

const CMS_STORAGE_KEY = 'alvina_website_cms_state_v2';

const DEFAULT_WEBSITE_CMS: WebsiteCmsState = {
  websiteStatus: 'Online',
  lastPublishedAt: '2026-11-12 04:15 PM',
  domains: [
    {
      id: 'dom-1',
      domain: 'alvinadress.com',
      isPrimary: true,
      isCanonical: true,
      status: 'Pending DNS',
      httpsEnabled: true,
      sslExpiry: '2027-02-14',
      verificationChecked: false,
    },
    {
      id: 'dom-2',
      domain: 'www.alvinadress.com',
      isPrimary: false,
      isCanonical: false,
      status: 'Unverified',
      httpsEnabled: true,
      sslExpiry: '2027-02-14',
      verificationChecked: false,
    },
  ],
  redirects: [
    { id: 'red-1', fromPath: '/eid-offer', toPath: '/landing/eid-special-offer', code: 301 },
    { id: 'red-2', fromPath: '/shop/three-piece', toPath: '/category/three-piece', code: 301 },
  ],
  homepageStatus: 'Published',
  homepageDraftSections: INITIAL_HOMEPAGE_SECTIONS,
  homepagePublishedSections: INITIAL_HOMEPAGE_SECTIONS,
  header: {
    logoUrl: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    brandTitle: 'ALVINA',
    announcementEnabled: true,
    announcementText: 'Free Nationwide Delivery on Orders ৳3,000+ · New Season Dresses, Botanical Skincare & Beauty Parlour',
    phone: '+880 1956 591199',
    email: 'care@alvinadress.com',
    stickyHeader: true,
    showSearch: true,
    showCartIcon: true,
    showAccountIcon: true,
    showDressButton: true,
    showSkincareButton: true,
    showWhatsAppIcon: true,
    showMobileHeader: true,
    mobileMenuStyle: 'Drawer',
    bgColor: '#FFFFFF',
    textColor: '#141210',
    accentColor: '#B83B5E',
  },
  heroSettings: {
    enabled: true,
    headline: 'Timeless Dresses & Festive Couture',
    description: 'Handloom muslin sharees, breathable cotton kurtis, embroidered anarkalis & linen co-ords crafted for effortless elegance.',
    ctaLabel: 'Shop Now',
    ctaLink: '#catalog',
    desktopImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    mobileImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    desktopHeightPx: 540,
    mobileHeightPx: 420,
    focalPoint: 'center',
    textAlign: 'left',
    showOverlayLinks: true,
    overlayLinks: [
      { label: 'Discount Offers', action: 'discounts' },
      { label: 'Member Offers', action: 'members' },
      { label: 'Shop Dresses', action: 'dress' },
    ],
    startDate: '',
    endDate: '',
  },
  dressCategoryGrid: {
    enabled: true,
    heading: 'Dress Categories',
    subheading: 'Explore handcrafted boutique styles curated by silhouette & fabric',
    cardSizePreset: 'medium',
    customWidthPx: 220,
    customHeightPx: 260,
    aspectRatio: '3:4',
    objectFit: 'cover',
    columns: 4,
    labelPosition: 'below',
    cardStyle: 'bordered',
  },
  popupConfig: {
    enabled: false,
    title: 'Welcome to ALVINA Couture',
    subtitle: 'Festive Dresses, Botanical Skincare & In-Parlour Beauty Appointments',
    offerText: 'Enjoy Free Delivery Nationwide on orders ৳3,000+ — inside Dhaka in 24–48 hours.',
    imageUrl: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    ctaLabel: 'Explore Dresses',
    ctaLink: '/dress',
    startDate: '',
    endDate: '',
    frequency: 'once_day',
    cooldownHours: 24,
    deviceTarget: 'all',
  },
  infoBlocks: {
    dress: {
      title: 'ALVINA Boutique Dress Collection',
      body: 'Every ALVINA three-piece, kurti, anarkali, saree, and co-ord set is tailored for women in standard sizes 36–48 and bespoke stitched sizes 50–56 (standard tailoring charge ৳600 applies on stitched couture orders).',
    },
    skincare: {
      title: 'Botanical & Barrier-Care Skincare',
      body: 'Curated serums, gentle cleansers, hydrating toners, sunscreens, and night treatments designed specifically for humid South Asian skin needs — always kept strictly separate from apparel.',
    },
    beauty: {
      title: 'ALVINA Beauty Parlour Studio',
      body: 'Private In-Parlour bridal artistry, party glam makeup, hair rituals, facials, and nail & lash appointments at our Adabor, Mohammadpur studio with verified specialist scheduling.',
    },
  },
  benefits: [
    {
      id: 'ben-delivery',
      title: 'Free Delivery ৳3,000+',
      subtitle: 'Inside Dhaka ৳80 · Outside Dhaka ৳150',
      icon: 'truck',
    },
    {
      id: 'ben-authentic',
      title: 'Authentic Craft & Skincare',
      subtitle: 'Quality inspected boutique fabrics & genuine formulas',
      icon: 'shield',
    },
    {
      id: 'ben-exchange',
      title: 'Easy 7-Day Size Exchange',
      subtitle: 'Hassle-free exchange on standard ready dresses',
      icon: 'rotate',
    },
    {
      id: 'ben-parlour',
      title: 'In-Parlour Artistry',
      subtitle: 'Live appointment slots & certified bridal specialists',
      icon: 'sparkles',
    },
  ],
  menus: [
    { id: 'm1', label: 'Home', link: '/', linkType: 'internal', menuType: 'Main Menu', style: 'Link', parentId: null, sortOrder: 1 },
    { id: 'm2', label: 'Dress', link: '/dress', linkType: 'internal', menuType: 'Main Menu', style: 'Mega Menu', parentId: null, sortOrder: 2 },
    { id: 'm3', label: 'Skincare', link: '/skincare', linkType: 'internal', menuType: 'Main Menu', style: 'Mega Menu', parentId: null, sortOrder: 3 },
    { id: 'm4', label: 'Beauty Parlour', link: '/beauty-parlour', linkType: 'internal', menuType: 'Main Menu', style: 'Mega Menu', parentId: null, sortOrder: 4 },
    { id: 'm5', label: 'Size Guide (36–56)', link: '/page/size-guide', linkType: 'internal', menuType: 'Footer Menu', style: 'Link', parentId: null, sortOrder: 5 },
    { id: 'm6', label: 'Return & Exchange Policy', link: '/page/return-policy', linkType: 'internal', menuType: 'Footer Menu', style: 'Link', parentId: null, sortOrder: 6 },
  ],
  banners: [
    {
      id: 'ban-1',
      title: 'Timeless Dresses & Festive Couture',
      subtitle: 'Handloom muslin sharees, breathable cotton kurtis, embroidered anarkalis & linen co-ords crafted for effortless elegance.',
      buttonText: 'Shop Now',
      link: '/dress',
      desktopImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      mobileImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
      startDate: '2026-01-01',
      endDate: '2027-12-31',
      position: 'Hero Main',
      sortOrder: 1,
      status: 'Published',
    },
    {
      id: 'ban-2',
      title: 'Festive Silk & Handblock Edit',
      subtitle: 'Ready-to-ship boutique dresses in sizes 36–56 across Bangladesh',
      buttonText: 'Explore Silk & Kurti',
      link: '/category/kurti',
      desktopImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
      mobileImage: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
      startDate: '2026-01-01',
      endDate: '2027-12-31',
      position: 'Mid Collection',
      sortOrder: 2,
      status: 'Published',
    },
  ],
  pages: [
    {
      id: 'pg-about',
      title: 'About ALVINA',
      slug: 'about-us',
      type: 'About Us',
      contentBn: 'ALVINA বাংলাদেশের প্রিমিয়াম উইমেন্স ফ্যাশন, গার্লস ফ্যাশন, জুয়েলারি ও বিউটি লাইফস্টাইল ব্র্যান্ড। প্রতিটি ডিজাইনে আমরা মানসম্মত ফেব্রিক ও আধুনিক আভিজাত্য নিশ্চিত করি।',
      contentEn: 'ALVINA — Beauty in Every Little Thing. A curated Bangladeshi boutique for women’s apparel, girls’ fashion, fine jewellery, and skincare.',
      seoTitle: 'About Us | ALVINA Bangladesh',
      seoDescription: 'Learn about ALVINA fashion & lifestyle brand story in Bangladesh.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-10',
    },
    {
      id: 'pg-contact',
      title: 'Contact Us',
      slug: 'contact-us',
      type: 'Contact Us',
      contentBn: 'শ্যোরুম ঠিকানা: মোহাম্মদপুর, আদাবর, ঢাকা-১২০৭। হটলাইন: +880 1956 591199 (সকাল ১০টা – রাত ৯টা)।',
      contentEn: 'Flagship Showroom: Adabor, Mohammadpur, Dhaka-1207. Hotline: +880 1956 591199 (10 AM – 9 PM).',
      seoTitle: 'Contact ALVINA | Hotline & Showroom',
      seoDescription: 'Reach ALVINA customer care via phone, WhatsApp or visit our Dhaka showroom.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-10',
    },
    {
      id: 'pg-faq',
      title: 'Frequently Asked Questions',
      slug: 'faq',
      type: 'FAQ',
      contentBn: 'প্রশ্ন: ক্যাশ অন ডেলিভারি আছে কি? উত্তর: হ্যাঁ, সারাদেশে পণ্য হাতে পেয়ে দেখে মূল্য পরিশোধের সুবিধা রয়েছে।',
      contentEn: 'Q: Do you offer Cash on Delivery? A: Yes, nation-wide COD with parcel inspection before payment.',
      seoTitle: 'FAQ | ALVINA Store',
      seoDescription: 'Answers to shipping, sizing (36-56), and return questions at ALVINA.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-10',
    },
    {
      id: 'pg-delivery',
      title: 'Delivery Information',
      slug: 'delivery-information',
      type: 'Delivery Information',
      contentBn: 'ঢাকার ভেতরে ২৪–৪৮ ঘণ্টায় হোম ডেলিভারি (৳৭০), সাব-ঢাকা ৳১০০ এবং ঢাকার বাইরে ২–৩ কর্মদিবসে কুরিয়ার ডেলিভারি (৳১৩০)। ২৫০০৳+ অর্ডারে ফ্রি ডেলিভারি।',
      contentEn: 'Inside Dhaka delivery in 24-48 hours (৳70), Sub-Dhaka ৳100, Nationwide ৳130 (2-3 business days). Free delivery on orders ৳2,500+.',
      seoTitle: 'Delivery Information | ALVINA',
      seoDescription: 'Delivery timeline and courier charges across Bangladesh.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-11',
    },
    {
      id: 'pg-return',
      title: 'Return & Exchange Policy',
      slug: 'return-policy',
      type: 'Return & Exchange Policy',
      contentBn: 'পণ্য ডেলিভারি পাওয়ার পর ৭ দিনের মধ্যে সাইজ পরিবর্তন অথবা উৎপাদনগত ত্রুটির ক্ষেত্রে সহজ এক্সচেঞ্জ সুবিধা প্রযোজ্য।',
      contentEn: 'Enjoy hassle-free 7-day size exchange or defect replacement for unworn items with original tags.',
      seoTitle: 'Return & Exchange Policy | ALVINA',
      seoDescription: '7-day size exchange and return policy for ALVINA dresses and jewellery.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-11',
    },
    {
      id: 'pg-privacy',
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      type: 'Privacy Policy',
      contentBn: 'কাস্টমারের নাম, মোবাইল নম্বর ও ঠিকানা শুধুমাত্র অর্ডার প্রসেসিং ও ডেলিভারির কাজে সুরক্ষিতভাবে ব্যবহৃত হয়।',
      contentEn: 'Customer contact details and addresses are strictly protected and used exclusively for order fulfillment and delivery updates.',
      seoTitle: 'Privacy Policy | ALVINA',
      seoDescription: 'How ALVINA protects customer personal data.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-11',
    },
    {
      id: 'pg-terms',
      title: 'Terms & Conditions',
      slug: 'terms-and-conditions',
      type: 'Terms & Conditions',
      contentBn: 'অর্ডার কনফার্মেশনের সময় সঠিক ফোন নম্বর ও ঠিকানা প্রদান আবশ্যক। প্লাস সাইজ ৫০–৫৬ অর্ডারে স্ট্যান্ডার্ড টেইলারিং সারচার্জ প্রযোজ্য।',
      contentEn: 'Accurate phone and shipping details are required upon order confirmation. Standard plus-size tailoring surcharge applies for sizes 50–56.',
      seoTitle: 'Terms & Conditions | ALVINA',
      seoDescription: 'Store terms and conditions for ALVINA Ecommerce.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-11',
    },
    {
      id: 'pg-size-guide',
      title: 'Size Guide (36–56)',
      slug: 'size-guide',
      type: 'Size Guide',
      contentBn: 'স্ট্যান্ডার্ড সাইজ ৩৬, ৩৮, ৪০, ৪২, ৪৪, ৪৬, ৪৮। প্লাস সাইজ ৫০, ৫২, ৫৪, ৫৬ (+৳১৫০)। প্রতিটি বডি মাপ ইঞ্চিতে দেওয়া হয়েছে।',
      contentEn: 'Standard boutique sizing covers chest 36–48 inches and Plus Sizes 50–56 inches (+৳150 surcharge).',
      seoTitle: 'Size Guide 36-56 | ALVINA',
      seoDescription: 'Complete women boutique measurement guide from 36 to 56.',
      robots: 'index,follow',
      status: 'Published',
      updatedAt: '2026-11-12',
    },
  ],
  categoryDesign: {
    bannerImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    bannerTitle: 'Women’s Fashion, Jewellery & Beauty Collections',
    description: 'সবগুলো কালেকশন সরাসরি ALVINA শেয়ার্ড ক্যাটালগ থেকে রিয়েল স্টক ও অফার প্রাইস সহ প্রদর্শিত হচ্ছে।',
    gridColumns: 4,
    enableSorting: true,
    sortOptions: ['Newest', 'Price Low-High', 'Price High-Low', 'Best Selling'],
    enableFilters: true,
    filters: { price: true, size: true, fabric: true, inStockOnly: true },
    categorySeoTitle: 'Shop All Women Fashion Categories | ALVINA',
    categorySeoDescription: 'Browse Three-Piece, Kurti, Anarkali, Co-Ord Sets, Jewellery & Skincare.',
    featuredProductIds: [1, 2, 3, 4],
  },
  productDesign: {
    galleryLayout: 'Left Thumbnails',
    showProductName: true,
    showPrice: true,
    showDiscount: true,
    showSizeSelector: true,
    showColorSelector: true,
    showStockStatus: true,
    showQuantity: true,
    showAddToCart: true,
    showBuyNow: true,
    showDeliveryInfo: true,
    showDescription: true,
    showSpecifications: true,
    showSizeGuide: true,
    showReviews: true,
    showRelatedProducts: true,
    showTrustInfo: true,
    trustBadgesText: '100% Authentic Fabric · Nation-wide Cash on Delivery · 7-Day Easy Exchange',
  },
  checkoutDesign: {
    cartLayout: 'Slide Drawer',
    checkoutLayout: '1-Page Fast COD',
    showEmailField: false,
    showDeliveryNoteField: true,
    enableDeliveryAreaSelection: true,
    insideDhakaFee: 80,
    subDhakaFee: 100,
    outsideDhakaFee: 150,
    freeDeliveryThreshold: 3000,
    paymentMethods: { cod: true, bkash: true, nagad: true, card: false },
    showCouponField: true,
    showReferralDiscount: true,
    referralDiscountPercent: 5,
    showOrderSummary: true,
    requireTermsAgreement: true,
    termsText: 'আমি ALVINA-এর ডেলিভারি ও রিটার্ন পলিসির শর্তাবলী মেনে নিচ্ছি।',
  },
  footer: {
    logoUrl: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    businessName: 'ALVINA — Beauty in Every Little Thing',
    aboutShort: 'বাংলাদেশের নারীদের জন্য আধুনিক, শালীন ও আভিজাত্যপূর্ণ ড্রেস, স্কিনকেয়ার এবং প্রাইভেট বিউটি পার্লার স্টুডিও।',
    phone: '+880 1956 591199',
    email: 'care@alvinadress.com',
    address: 'মোহাম্মদপুর, আদাবর, ঢাকা-১২০৭, বাংলাদেশ',
    facebookUrl: 'https://facebook.com/alvinadress',
    instagramUrl: 'https://instagram.com/alvinadress',
    youtubeUrl: 'https://youtube.com/@alvinadress',
    tiktokUrl: 'https://tiktok.com/@alvinadress',
    whatsappUrl: 'https://wa.me/8801956591199',
    whatsappNumber: '8801956591199',
    showNewsletter: true,
    newsletterHeading: 'Subscribe for private drops, skincare tips & seasonal lookbooks',
    copyrightText: '© 2026 ALVINA Bangladesh. All rights reserved.',
    paymentIcons: { cod: true, bkash: true, nagad: true, rocket: true, card: false, bank: true },
  },
  seo: {
    globalTitle: 'ALVINA — Women’s Fashion & Botanical Skincare | Bangladesh',
    globalDescription: 'Shop handcrafted women’s dresses, three-pieces, designer kurtis, and botanical skincare across Bangladesh with Cash on Delivery & Bank Transfer.',
    globalKeywords: 'women dress bangladesh, three piece, anarkali, kurti, botanical skincare, hyaluronic serum, sunscreen spf 50, alvina',
    canonicalBaseUrl: 'https://alvinadress.com',
    ogImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    robotsTxt: 'User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: https://alvinadress.com/sitemap.xml',
    organizationName: 'ALVINA Bangladesh',
    organizationPhone: '+8801956591199',
    organizationLogo: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    structuredDataEnabled: true,
    sitemapEnabled: true,
  },
  productDisplay: INITIAL_PRODUCT_DISPLAY_CONFIG,
  deliveryConfig: INITIAL_DELIVERY_CONFIG,
  paymentConfig: INITIAL_PAYMENT_CONFIG,
  siteAssets: [
    {
      id: 'ast-logo',
      name: 'ALVINA Primary Emblem',
      assetType: 'Logo',
      url: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      uploadedAt: '2026-11-10',
    },
    {
      id: 'ast-hero',
      name: 'Eid Hero Desktop Banner',
      assetType: 'Banner',
      url: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
      uploadedAt: '2026-11-11',
    },
    {
      id: 'ast-font',
      name: 'Playfair Display & Plus Jakarta Sans (Google Fonts OFL)',
      assetType: 'Font',
      url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap',
      licenseNote: 'SIL Open Font License 1.1',
      uploadedAt: '2026-11-01',
    },
  ],
  history: [
    {
      id: 'wh-1',
      page: 'Homepage Builder',
      version: 'v3.2',
      editor: 'Alvina Admin',
      date: '2026-11-12 04:15 PM',
      previousVersionSummary: 'v3.1 — Standard 8 Homepage Sections',
      publishedVersionSummary: 'v3.2 — Published Eid 2026 Hero, Best Sellers & Reviews',
      snapshot: {
        homepagePublishedSections: INITIAL_HOMEPAGE_SECTIONS,
      },
    },
    {
      id: 'wh-2',
      page: 'Header & Checkout Config',
      version: 'v3.1',
      editor: 'Alvina Admin',
      date: '2026-11-10 01:40 PM',
      previousVersionSummary: 'v3.0 — Default Shipping ৳80',
      publishedVersionSummary: 'v3.1 — Updated Inside Dhaka ৳70 & 5% Referral Display',
      snapshot: {},
    },
  ],
};

type CmsListener = (state: WebsiteCmsState) => void;
const cmsListeners = new Set<CmsListener>();

export const subscribeWebsiteCms = (listener: CmsListener): (() => void) => {
  cmsListeners.add(listener);
  return () => {
    cmsListeners.delete(listener);
  };
};

export const getWebsiteCmsState = (): WebsiteCmsState => {
  try {
    const raw = localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(DEFAULT_WEBSITE_CMS));
      return DEFAULT_WEBSITE_CMS;
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WEBSITE_CMS,
      ...parsed,
      header: { ...DEFAULT_WEBSITE_CMS.header, ...(parsed.header || {}) },
      heroSettings: { ...DEFAULT_WEBSITE_CMS.heroSettings!, ...(parsed.heroSettings || {}) },
      dressCategoryGrid: { ...DEFAULT_WEBSITE_CMS.dressCategoryGrid!, ...(parsed.dressCategoryGrid || {}) },
      popupConfig: { ...DEFAULT_WEBSITE_CMS.popupConfig!, ...(parsed.popupConfig || {}) },
      infoBlocks: {
        dress: { ...DEFAULT_WEBSITE_CMS.infoBlocks!.dress, ...(parsed.infoBlocks?.dress || {}) },
        skincare: { ...DEFAULT_WEBSITE_CMS.infoBlocks!.skincare, ...(parsed.infoBlocks?.skincare || {}) },
        beauty: { ...DEFAULT_WEBSITE_CMS.infoBlocks!.beauty, ...(parsed.infoBlocks?.beauty || {}) },
      },
      benefits: Array.isArray(parsed.benefits) && parsed.benefits.length > 0 ? parsed.benefits : DEFAULT_WEBSITE_CMS.benefits,
      footer: {
        ...DEFAULT_WEBSITE_CMS.footer,
        ...(parsed.footer || {}),
        paymentIcons: { ...DEFAULT_WEBSITE_CMS.footer.paymentIcons, ...(parsed.footer?.paymentIcons || {}) },
      },
      seo: { ...DEFAULT_WEBSITE_CMS.seo, ...(parsed.seo || {}) },
      productDesign: { ...DEFAULT_WEBSITE_CMS.productDesign, ...(parsed.productDesign || {}) },
      checkoutDesign: {
        ...DEFAULT_WEBSITE_CMS.checkoutDesign,
        ...(parsed.checkoutDesign || {}),
        paymentMethods: { ...DEFAULT_WEBSITE_CMS.checkoutDesign.paymentMethods, ...(parsed.checkoutDesign?.paymentMethods || {}) },
      },
      productDisplay: { ...INITIAL_PRODUCT_DISPLAY_CONFIG, ...(parsed.productDisplay || {}) },
      deliveryConfig: { ...INITIAL_DELIVERY_CONFIG, ...(parsed.deliveryConfig || {}) },
      paymentConfig: { ...INITIAL_PAYMENT_CONFIG, ...(parsed.paymentConfig || {}) },
    };
  } catch {
    return DEFAULT_WEBSITE_CMS;
  }
};

export const getDefaultWebsiteCmsState = (): WebsiteCmsState => DEFAULT_WEBSITE_CMS;

export const saveWebsiteCmsState = (next: WebsiteCmsState) => {
  try {
    localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  cmsListeners.forEach((fn) => fn(next));
};
