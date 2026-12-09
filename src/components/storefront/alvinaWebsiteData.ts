import { BankMfsAccount, Product, ShopLookConfig, WebsiteOfferCampaign } from '../../types';

export type StoreLanguage = 'en' | 'bn';
export type StoreDepartment = 'all' | 'dress' | 'skincare';
export type InfoSectionKey =
  | 'about'
  | 'delivery'
  | 'return'
  | 'payment'
  | 'privacy'
  | 'terms'
  | 'faq'
  | 'contact';

export interface ColorVariant {
  name: string;
  hex: string;
  imageIndex: number;
  stock?: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface AlvinaProduct {
  id: string;
  erpId?: number;
  sku: string;
  name: string;
  brand: string;
  department: 'dress' | 'skincare';
  category: string;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountEnabled?: boolean;
  discountStartAt?: string;
  discountEndAt?: string;
  images: string[];
  sizes: string[];
  sizeStock?: Record<string, number>;
  outOfStockSizes?: string[];
  colors?: string[];
  colorVariants?: ColorVariant[];
  stock: number;
  isTrending?: boolean;
  isBestseller?: boolean;
  isNewArrival?: boolean;
  isLimitedEdition?: boolean;
  limitedStockLeft?: number;
  isMembersOnly?: boolean;
  occasions?: string[];
  keywords?: string[];
  description: string;
  fabric?: string;
  careInstructions?: string;
  volume?: string;
  skinType?: string;
  ingredients?: string;
  howToUse?: string;
  benefits?: string[];
  precautions?: string;
  authenticity?: string;
  specifications?: ProductSpec[];
  relatedIds?: string[];
}

export interface LookItem {
  id: string;
  productId: string;
  brand: string;
  title: string;
  price: number;
  originalPrice?: number;
  kind: string;
  crop: string;
  sizes: string[];
  image: string;
}

export interface LookBundle {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  allowIndividualPurchase: boolean;
  bundleDiscountPercent: number;
  items: LookItem[];
}

export interface OfferBanner {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  type: 'public' | 'member';
  couponCode?: string;
  minOrder?: number;
  discountLabel?: string;
  filterDepartment?: StoreDepartment;
  filterOccasion?: string;
  expiresAt: string;
  bannerImage: string;
}

export interface StoreCoupon {
  code: string;
  title: string;
  description: string;
  type: 'fixed' | 'percent' | 'free-delivery';
  value: number;
  minOrder: number;
  maxDiscount?: number;
  department?: 'dress' | 'skincare';
  membersOnly: boolean;
  usageLimitPerCustomer?: number;
  expiresAt: string;
}

export interface ReceivingBank {
  id: string;
  shortCode: string;
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  branchName: string;
  routingNumber: string;
  accountType: string;
  instructions: string;
}

export interface MfsChannelConfig {
  label: string;
  number: string;
  type: string;
  instructions: string;
}

export interface StoreReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  reply?: string;
  images?: string[];
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
}

export const STORE_IMAGES = {
  hero: '/assets/aistudio/hero_alvina_campaign_1795186052467_d8510ed0.jpg',
  lemonAngrakha: '/assets/aistudio/look_lemon_angrakha_1795186052684_2d09dbff.jpg',
  roseAnarkali: '/assets/aistudio/look_rose_anarkali_1795186053111_f14a832b.jpg',
  ivorySharee: '/assets/aistudio/look_ivory_muslin_sharee_1795186052923_d944280e.jpg',
  taupeCoord: '/assets/aistudio/look_taupe_linen_coord_1795186052897_a9b06033.jpg',
  boneKaftan: '/assets/aistudio/look_bone_kaftan_1795186052755_3b84476a.jpg',
  plumKoti: '/assets/aistudio/look_plum_koti_kurti_1795186052695_9077898b.jpg',
  sageKurti: '/assets/aistudio/look_sage_block_kurti_1795186052852_38b81b0e.jpg',
  blackFestive: '/assets/aistudio/look_black_festive_kurti_1795186052691_7cf6bbaf.jpg',
  serum: '/assets/aistudio/skincare_serum_dropper_1795186052276_951ea420.jpg',
  cleanserCream: '/assets/aistudio/skincare_cream_cleanser_1795186052773_909c2808.jpg',
  sunscreen: '/assets/aistudio/skincare_sunscreen_tube_1795186052794_d59af075.jpg',
};

export const STORE_PAYMENT_CONFIG = {
  brandName: 'ALVINA',
  whatsappNumber: '+8801711002233',
  messengerUrl: 'https://m.me/alvina.bd',
  supportEmail: 'support@alvinabd.com',
  deliveryChargeDhaka: 80,
  deliveryChargeOutsideDhaka: 150,
  freeDeliveryThreshold: 2500,
  memberFreeDeliveryMin: 1800,
  pointsPerHundredTaka: 1,
  mobileBanking: {
    bKash: {
      label: 'বিকাশ (Merchant / Personal)',
      number: '01700-112233',
      type: 'Payment / Send Money',
      instructions:
        'বিকাশ অ্যাপ থেকে Payment অথবা Send Money অপশনে গিয়ে নির্ধারিত টাকা পাঠান এবং আপনার ট্রানজেকশন আইডি (TrxID) নিচে লিখুন।',
    },
    Nagad: {
      label: 'নগদ (Personal)',
      number: '01800-112233',
      type: 'Send Money',
      instructions:
        'নগদ অ্যাপ থেকে Send Money করে রেফারেন্সে আপনার মোবাইল নম্বর দিন এবং TrxID জমা দিন।',
    },
    Rocket: {
      label: 'রকেট (Personal)',
      number: '01900-112233-4',
      type: 'Send Money',
      instructions:
        'রকেট অ্যাপ বা *322# থেকে Send Money সম্পন্ন করে আপনার ১০-সংখ্যার নম্বর ও TrxID জমা দিন।',
    },
  } as Record<'bKash' | 'Nagad' | 'Rocket', MfsChannelConfig>,
  receivingBanks: [
    {
      id: 'bank-city',
      shortCode: 'CITY',
      bankName: 'দি সিটি ব্যাংক পিএলসি (The City Bank PLC)',
      accountHolderName: 'ALVINA Lifestyle Bangladesh',
      accountNumber: '1102345678901',
      branchName: 'গুলশান-২ শাখা, ঢাকা',
      routingNumber: '225261729',
      accountType: 'Current / Business Account',
      instructions:
        'NPSB / BEFTN বা সিটি ব্যাংক অ্যাপের মাধ্যমে ট্রান্সফার করার সময় রেফারেন্সে আপনার নাম ও মোবাইল নম্বর উল্লেখ করুন।',
    },
    {
      id: 'bank-brac',
      shortCode: 'BRAC',
      bankName: 'ব্র্যাক ব্যাংক পিএলসি (BRAC Bank PLC)',
      accountHolderName: 'ALVINA Lifestyle Bangladesh',
      accountNumber: '1501204987654001',
      branchName: 'বনানী শাখা, ঢাকা',
      routingNumber: '060260434',
      accountType: 'Current / Business Account',
      instructions:
        'অ্যাস্ট্রা বা BEFTN ট্রান্সফার শেষে ডিপোজিট স্লিপ বা স্ক্রিনশট সংরক্ষণ করে নিচের ফর্মে ট্রানজেকশন রেফারেন্স জমা দিন।',
    },
  ] as ReceivingBank[],
};

export function buildWhatsappLink(message: string, customPhone?: string): string {
  const num = (customPhone || STORE_PAYMENT_CONFIG.whatsappNumber).replace(/[^\d]/g, '');
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export const DRESS_SUBCATEGORIES = [
  { id: 'all-dress', label: 'সব ড্রেস', labelEn: 'All Dresses' },
  { id: 'kurti', label: 'কুর্তি', labelEn: 'Kurti' },
  { id: 'anarkali', label: 'আনারকলি', labelEn: 'Anarkali' },
  { id: 'angarkha', label: 'আঙ্গরখা', labelEn: 'Angrakha' },
  { id: 'coord', label: 'কো-অর্ড সেট', labelEn: 'Co-ord Sets' },
  { id: 'kaftan', label: 'কাফতান ও খাদি', labelEn: 'Kaftan & Khadi' },
  { id: 'koti', label: 'কোটি কুর্তি', labelEn: 'Koti Kurti' },
  { id: 'sharee', label: 'মসলিন ও শাড়ি', labelEn: 'Muslin & Sharee' },
  { id: 'pant', label: 'প্যান্ট', labelEn: 'Pants' },
  { id: 'dupatta', label: 'দুপাট্টা', labelEn: 'Dupatta' },
];

export const SKINCARE_SUBCATEGORIES = [
  { id: 'all-skincare', label: 'সব স্কিনকেয়ার', labelEn: 'All Skincare' },
  { id: 'facewash', label: 'ফেসওয়াশ', labelEn: 'Facewash' },
  { id: 'cleanser', label: 'ক্লিনজার', labelEn: 'Cleanser' },
  { id: 'serum', label: 'সিরাম', labelEn: 'Serum' },
  { id: 'moisturizer', label: 'ময়েশ্চারাইজার', labelEn: 'Moisturizer' },
  { id: 'sunscreen', label: 'সানস্ক্রিন', labelEn: 'Sunscreen' },
  { id: 'toner', label: 'টোনার', labelEn: 'Toner' },
  { id: 'nightcream', label: 'নাইট ক্রিম', labelEn: 'Night Cream' },
  { id: 'lipcare', label: 'লিপ কেয়ার', labelEn: 'Lip Care' },
  { id: 'acnecare', label: 'অ্যাকনে কেয়ার', labelEn: 'Acne Care' },
  { id: 'brightening', label: 'ব্রাইটেনিং', labelEn: 'Brightening' },
];

export const CIRCULAR_CATEGORIES = [
  { id: 'ic-kurti', label: 'কুর্তি', labelEn: 'Kurti', department: 'dress' as const, category: 'kurti', image: STORE_IMAGES.sageKurti },
  { id: 'ic-anarkali', label: 'আনারকলি', labelEn: 'Anarkali', department: 'dress' as const, category: 'anarkali', image: STORE_IMAGES.roseAnarkali },
  { id: 'ic-angarkha', label: 'আঙ্গরখা', labelEn: 'Angrakha', department: 'dress' as const, category: 'angarkha', image: STORE_IMAGES.lemonAngrakha },
  { id: 'ic-sharee', label: 'মসলিন শাড়ি', labelEn: 'Muslin Sharee', department: 'dress' as const, category: 'sharee', image: STORE_IMAGES.ivorySharee },
  { id: 'ic-coord', label: 'কো-অর্ড', labelEn: 'Co-ord Sets', department: 'dress' as const, category: 'coord', image: STORE_IMAGES.taupeCoord },
  { id: 'ic-kaftan', label: 'কাফতান', labelEn: 'Kaftan', department: 'dress' as const, category: 'kaftan', image: STORE_IMAGES.boneKaftan },
  { id: 'ic-pant', label: 'প্যান্ট', labelEn: 'Pants', department: 'dress' as const, category: 'pant', image: STORE_IMAGES.plumKoti },
  { id: 'ic-dupatta', label: 'দুপাট্টা', labelEn: 'Dupatta', department: 'dress' as const, category: 'dupatta', image: STORE_IMAGES.lemonAngrakha },
  { id: 'ic-serum', label: 'সিরাম', labelEn: 'Serum', department: 'skincare' as const, category: 'serum', image: STORE_IMAGES.serum },
  { id: 'ic-facewash', label: 'ফেসওয়াশ', labelEn: 'Facewash', department: 'skincare' as const, category: 'facewash', image: STORE_IMAGES.cleanserCream },
  { id: 'ic-moisturizer', label: 'ময়েশ্চারাইজার', labelEn: 'Moisturizer', department: 'skincare' as const, category: 'moisturizer', image: STORE_IMAGES.cleanserCream },
  { id: 'ic-sunscreen', label: 'সানস্ক্রিন', labelEn: 'Sunscreen', department: 'skincare' as const, category: 'sunscreen', image: STORE_IMAGES.sunscreen },
];

export const OCCASION_FILTERS = [
  { id: 'all', labelBn: 'সকল উপলক্ষ', labelEn: 'All Occasions' },
  { id: 'eid', labelBn: 'ঈদ ও উৎসব', labelEn: 'Eid & Festive' },
  { id: 'wedding', labelBn: 'দাওয়াত ও বিয়ে', labelEn: 'Wedding & Party' },
  { id: 'office', labelBn: 'অফিস ও ক্যাজুয়াল', labelEn: 'Office & Casual' },
  { id: 'everyday', labelBn: 'প্রতিদিনের ব্যবহার', labelEn: 'Everyday Wear' },
  { id: 'skincare-gift', labelBn: 'স্কিনকেয়ার গিফট', labelEn: 'Skincare Gift' },
  { id: 'limited', labelBn: 'লিমিটেড এডিশন', labelEn: 'Limited Edition' },
];

export const INITIAL_ALVINA_PRODUCTS: AlvinaProduct[] = [
  {
    id: 'prod-lemon-angrakha',
    sku: 'ALV-DR-101',
    name: 'লেমন সুতি আঙ্গরখা কুর্তি',
    brand: 'ALVINA Atelier',
    department: 'dress',
    category: 'angarkha',
    categoryLabel: 'আঙ্গরখা কুর্তি',
    price: 1650,
    originalPrice: 1950,
    images: [STORE_IMAGES.lemonAngrakha, STORE_IMAGES.boneKaftan, STORE_IMAGES.hero],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    outOfStockSizes: ['XXL'],
    colors: ['প্যাস্টেল লেমন', 'ক্রিম আইভরি'],
    colorVariants: [
      { name: 'প্যাস্টেল লেমন', hex: '#EFE39A', imageIndex: 0, stock: 12 },
      { name: 'ক্রিম আইভরি', hex: '#F3EEE1', imageIndex: 1, stock: 6 },
    ],
    stock: 18,
    isTrending: true,
    occasions: ['everyday', 'eid', 'office'],
    keywords: ['angrakha', 'kurti', 'lemon', 'cotton', 'আঙ্গরখা', 'কুর্তি', 'সুতি', 'হলুদ', 'ALV-DR-101'],
    description:
      'হালকা ও আরামদায়ক প্রিমিয়াম ভয়েল সুতি কাপড়ে সূক্ষ্ম সাদা চিকন সুতার কাজের আঙ্গরখা কুর্তি। বাংলাদেশের আবহাওয়ার জন্য সারাদিন আরামদায়ক।',
    fabric: '১০০% প্রিমিয়াম কম্বড কটন ভয়েল',
    careInstructions: 'হালকা ডিটারজেন্টে হাতে ধোবেন এবং ছায়ায় শুকাবেন।',
    specifications: [
      { label: 'কাপড়ের ধরন', value: '১০০% কম্বড কটন ভয়েল' },
      { label: 'কাজের ধরন', value: 'চিকন সুতার এমব্রয়ডারি' },
      { label: 'ফিট', value: 'রেগুলার এ-লাইন ফিট' },
    ],
    relatedIds: ['prod-ivory-pant', 'prod-lemon-dupatta', 'prod-sage-kurti'],
  },
  {
    id: 'prod-ivory-pant',
    sku: 'ALV-DR-102',
    name: 'আইভরি স্ট্রেইট কটন প্যান্ট',
    brand: 'ALVINA Basics',
    department: 'dress',
    category: 'pant',
    categoryLabel: 'প্যান্ট',
    price: 580,
    originalPrice: 680,
    images: [STORE_IMAGES.taupeCoord, STORE_IMAGES.plumKoti],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['আইভরি'],
    colorVariants: [{ name: 'আইভরি', hex: '#F4F1EA', imageIndex: 0, stock: 25 }],
    stock: 25,
    isBestseller: true,
    occasions: ['everyday', 'office'],
    keywords: ['pant', 'trouser', 'ivory', 'প্যান্ট', 'সাদা', 'ALV-DR-102'],
    description: 'সব কুর্তি ও টিউনিকের সাথে মানানসই নরম ইলাস্টিক ওয়েস্ট ও পকেট সহ স্ট্রেইট কাট প্যান্ট।',
    fabric: 'ব্রিদেবল কটন-লিনেন ব্লেন্ড',
    careInstructions: 'মেশিন ওয়াশ করা যাবে (৩০°C)।',
    relatedIds: ['prod-lemon-angrakha', 'prod-sage-kurti'],
  },
  {
    id: 'prod-lemon-dupatta',
    sku: 'ALV-DR-103',
    name: 'অরগাঞ্জা এমব্রয়ডারি দুপাট্টা',
    brand: 'ALVINA Atelier',
    department: 'dress',
    category: 'dupatta',
    categoryLabel: 'দুপাট্টা',
    price: 490,
    images: [STORE_IMAGES.roseAnarkali, STORE_IMAGES.ivorySharee],
    sizes: ['Free Size'],
    colors: ['ডাস্টি রোজ', 'আইভরি'],
    colorVariants: [
      { name: 'ডাস্টি রোজ', hex: '#D8A0A8', imageIndex: 0, stock: 14 },
      { name: 'আইভরি', hex: '#F5F2EA', imageIndex: 1, stock: 10 },
    ],
    stock: 24,
    occasions: ['eid', 'wedding', 'everyday'],
    keywords: ['dupatta', 'orna', 'organza', 'দুপাট্টা', 'ওড়না', 'ALV-DR-103'],
    description: 'স্ক্যালপড বর্ডার এবং হালকা ফ্লোরাল এমব্রয়ডারি সহ ২.৫ মিটার সিল্ক-অরগাঞ্জা দুপাট্টা।',
    fabric: 'সিল্ক অরগাঞ্জা',
    careInstructions: 'শুধুমাত্র ড্রাই ক্লিন বা কোমল হাতে ধোবেন।',
    relatedIds: ['prod-rose-anarkali', 'prod-lemon-angrakha'],
  },
  {
    id: 'prod-rose-anarkali',
    sku: 'ALV-DR-104',
    name: 'ডাস্টি রোজ এমব্রয়ডারি আনারকলি',
    brand: 'ALVINA Couture',
    department: 'dress',
    category: 'anarkali',
    categoryLabel: 'আনারকলি',
    price: 3450,
    originalPrice: 4100,
    images: [STORE_IMAGES.roseAnarkali, STORE_IMAGES.blackFestive, STORE_IMAGES.plumKoti],
    sizes: ['S', 'M', 'L', 'XL'],
    outOfStockSizes: ['XL'],
    colors: ['ডাস্টি রোজ'],
    colorVariants: [{ name: 'ডাস্টি রোজ', hex: '#D8A0A8', imageIndex: 0, stock: 9 }],
    stock: 9,
    isTrending: true,
    isBestseller: true,
    isLimitedEdition: true,
    limitedStockLeft: 4,
    occasions: ['eid', 'wedding'],
    keywords: ['anarkali', 'gown', 'festive', 'rose', 'আনারকলি', 'ঈদ', 'বিয়ে', 'ALV-DR-104'],
    description:
      'উৎসব ও দাওয়াতের জন্য হাতে সূক্ষ্ম জরির কাজ ও রোজ-গোল্ড সীকুইন সমৃদ্ধ ১৬-কলির মসলিন আনারকলি এবং ম্যাচিং দুপাট্টা।',
    fabric: 'পিওর জর্জেট ও সফট ক্রেপ লাইনিং',
    careInstructions: 'ড্রাই ক্লিন করার পরামর্শ দেওয়া হয়।',
    specifications: [
      { label: 'পিস সংখ্যা', value: '৩ পিস (আনারকলি + প্যান্ট + অরগাঞ্জা ওড়না)' },
      { label: 'ঘের (Flare)', value: '১২০ ইঞ্চি ফুল ফ্লেয়ার' },
      { label: 'উপলক্ষ', value: 'ঈদ, পার্টি ও বিয়ে' },
    ],
    relatedIds: ['prod-black-festive', 'prod-serum-glow'],
  },
  {
    id: 'prod-ivory-muslin-sharee',
    sku: 'ALV-DR-105',
    name: 'হ্যান্ডলুম জামদানি মসলিন শাড়ি',
    brand: 'ALVINA Heritage',
    department: 'dress',
    category: 'sharee',
    categoryLabel: 'মসলিন ও শাড়ি',
    price: 4850,
    originalPrice: 5500,
    images: [STORE_IMAGES.ivorySharee, STORE_IMAGES.hero],
    sizes: ['Free Size'],
    colors: ['আইভরি গোল্ড'],
    colorVariants: [{ name: 'আইভরি গোল্ড', hex: '#ECE5D5', imageIndex: 0, stock: 6 }],
    stock: 6,
    isBestseller: true,
    isLimitedEdition: true,
    limitedStockLeft: 3,
    occasions: ['wedding', 'eid'],
    keywords: ['sharee', 'saree', 'muslin', 'jamdani', 'শাড়ি', 'মসলিন', 'জামদানি', 'ALV-DR-105'],
    description:
      'ঐতিহ্যবাহী তাঁতে বোনা হাফ-সিল্ক মসলিন শাড়ি, রোজ-গোল্ড জরি পাড় ও আনস্টিচড ব্লাউজ পিস সহ।',
    fabric: 'হাফ-সিল্ক ঢাকাই মসলিন (১২ হাত + ব্লাউজ পিস)',
    careInstructions: 'শুধুমাত্র ড্রাই ক্লিন ও ছায়ায় ভাঁজ করে সংরক্ষণ করুন।',
    relatedIds: ['prod-rose-anarkali', 'prod-sunscreen-uv'],
  },
  {
    id: 'prod-taupe-coord',
    sku: 'ALV-DR-106',
    name: 'টপ লিনেন টিউনিক ও ট্রাউজার কো-অর্ড',
    brand: 'ALVINA Studio',
    department: 'dress',
    category: 'coord',
    categoryLabel: 'কো-অর্ড সেট',
    price: 2150,
    originalPrice: 2450,
    images: [STORE_IMAGES.taupeCoord, STORE_IMAGES.sageKurti],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['টপ বেজ'],
    colorVariants: [{ name: 'টপ বেজ', hex: '#B8A99A', imageIndex: 0, stock: 14 }],
    stock: 14,
    isNewArrival: true,
    isTrending: true,
    occasions: ['office', 'everyday'],
    keywords: ['co-ord', 'linen', 'office', 'taupe', 'কো-অর্ড', 'অফিস', 'লিনেন', 'ALV-DR-106'],
    description:
      'অফিস, ইউনিভার্সিটি ও আউটিংয়ের জন্য ইউরোপিয়ান লিনেন-কটনে তৈরি স্মার্ট রিল্যাক্সড-ফিট টিউনিক ও ওয়াইড-লেগ ট্রাউজার সেট।',
    fabric: '৭০% লিনেন ৩০% অর্গানিক কটন',
    careInstructions: 'হালকা তাপমাত্রায় ইস্ত্রি করুন।',
    relatedIds: ['prod-lemon-angrakha', 'prod-lipcare-rose'],
  },
  {
    id: 'prod-bone-kaftan',
    sku: 'ALV-DR-107',
    name: 'বোন ব্লক-প্রিন্ট খাদি কাফতান',
    brand: 'ALVINA Craft',
    department: 'dress',
    category: 'kaftan',
    categoryLabel: 'কাফতান ও খাদি',
    price: 1890,
    originalPrice: 2200,
    images: [STORE_IMAGES.boneKaftan, STORE_IMAGES.lemonAngrakha],
    sizes: ['S', 'M', 'L', 'XL', 'Free Size'],
    colors: ['বোন হোয়াইট'],
    colorVariants: [{ name: 'বোন হোয়াইট', hex: '#F5F2EA', imageIndex: 0, stock: 11 }],
    stock: 11,
    isNewArrival: true,
    occasions: ['everyday', 'eid', 'office'],
    keywords: ['kaftan', 'khadi', 'block print', 'কাফতান', 'খাদি', 'ব্লক', 'ALV-DR-107'],
    description:
      'কুমিল্লার খাঁটি খাদি কাপড়ে হাতে করা বোটানিক্যাল ব্লক প্রিন্ট ও ম্যাচিং টাসেল সহ আরামদায়ক কাফতান।',
    fabric: '১০০% হ্যান্ডস্পুন খাদি কটন',
    careInstructions: 'প্রথমবার কোল্ড ওয়াশ করুন, সরাসরি রোদে শুকাবেন না।',
    relatedIds: ['prod-ivory-pant', 'prod-moisturizer-ceramide'],
  },
  {
    id: 'prod-plum-koti-set',
    sku: 'ALV-DR-108',
    name: 'বেরি-রোজ এমব্রয়ডারি কোটি ও কুর্তি',
    brand: 'ALVINA Couture',
    department: 'dress',
    category: 'koti',
    categoryLabel: 'কোটি কুর্তি',
    price: 2650,
    originalPrice: 3100,
    images: [STORE_IMAGES.plumKoti, STORE_IMAGES.roseAnarkali],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['আইভরি ও বেরি রোজ'],
    colorVariants: [{ name: 'আইভরি ও বেরি রোজ', hex: '#7A3E53', imageIndex: 0, stock: 8 }],
    stock: 8,
    occasions: ['eid', 'wedding', 'office'],
    keywords: ['koti', 'kurti', 'velvet', 'festive', 'কোটি', 'কুর্তি', 'ALV-DR-108'],
    description: 'আইভরি কটন কুর্তির ওপর আলাদাভাবে পরিধানযোগ্য সোনালি জরির কাজ করা বেরি-রোজ কোটি।',
    fabric: 'সিল্ক কটন কুর্তি + মাইক্রো-ভেলভেট কোটি',
    careInstructions: 'কোটি ড্রাই ক্লিন করুন; কুর্তি কোল্ড ওয়াশ।',
    isMembersOnly: true,
    relatedIds: ['prod-ivory-pant'],
  },
  {
    id: 'prod-sage-kurti',
    sku: 'ALV-DR-109',
    name: 'সেজ গ্রিন স্ক্রিন-প্রিন্ট কুর্তি সেট',
    brand: 'ALVINA Everyday',
    department: 'dress',
    category: 'kurti',
    categoryLabel: 'কুর্তি',
    price: 1380,
    originalPrice: 1600,
    images: [STORE_IMAGES.sageKurti, STORE_IMAGES.lemonAngrakha],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['সেজ গ্রিন'],
    colorVariants: [{ name: 'সেজ গ্রিন', hex: '#9CAF88', imageIndex: 0, stock: 16 }],
    stock: 16,
    occasions: ['everyday', 'office'],
    keywords: ['kurti', 'sage', 'screen print', 'cotton', 'কুর্তি', 'সবুজ', 'সুতি', 'ALV-DR-109'],
    description: 'বোটানিক্যাল ফ্লোরাল স্ক্রিন-প্রিন্ট ও ম্যাচিং কটন দুপাট্টা সহ নিত্যদিনের ব্যবহারের হালকা কুর্তি।',
    fabric: '১০০% সফট ভয়েল কটন',
    careInstructions: 'মেশিন ওয়াশ (জেন্টল মোড)।',
    relatedIds: ['prod-ivory-pant'],
  },
  {
    id: 'prod-black-festive',
    sku: 'ALV-DR-110',
    name: 'ব্ল্যাক মসলিন জারদৌসি উৎসব গাউন',
    brand: 'ALVINA Couture',
    department: 'dress',
    category: 'anarkali',
    categoryLabel: 'আনারকলি',
    price: 4450,
    originalPrice: 5200,
    images: [STORE_IMAGES.blackFestive, STORE_IMAGES.roseAnarkali],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['জেট ব্ল্যাক', 'ডাস্টি রোজ'],
    colorVariants: [
      { name: 'জেট ব্ল্যাক', hex: '#181818', imageIndex: 0, stock: 5 },
      { name: 'ডাস্টি রোজ', hex: '#D8A0A8', imageIndex: 1, stock: 3 },
    ],
    stock: 5,
    isBestseller: true,
    occasions: ['wedding', 'eid', 'limited'],
    keywords: ['black', 'muslin', 'festive', 'zardozi', 'কালো', 'মসলিন', 'উৎসব', 'ALV-DR-110'],
    description:
      'সন্ধ্যার দাওয়াত ও বিয়ের অনুষ্ঠানের জন্য রূপালি-রোজ জারদৌসি কাজের কালো মসলিন ফ্লেয়ার্ড ড্রেস ও শিয়ার দুপাট্টা।',
    fabric: 'পিওর ব্ল্যাক মসলিন ও স্যাটিন লাইনিং',
    careInstructions: 'শুধুমাত্র প্রফেশনাল ড্রাই ক্লিন।',
    isLimitedEdition: true,
    limitedStockLeft: 5,
    relatedIds: ['prod-serum-glow'],
  },
  {
    id: 'prod-serum-glow',
    sku: 'ALV-SK-201',
    name: 'নিয়াসিনামাইড ও রোজহিপ রেডিয়েন্স সিরাম',
    brand: 'ALVINA Botanics',
    department: 'skincare',
    category: 'serum',
    categoryLabel: 'সিরাম',
    price: 1150,
    originalPrice: 1350,
    images: [STORE_IMAGES.serum, STORE_IMAGES.cleanserCream],
    sizes: ['৩০ মি.লি.'],
    colors: ['ফ্রস্টেড রোজ গ্লাস'],
    colorVariants: [{ name: 'ফ্রস্টেড রোজ গ্লাস', hex: '#E8B8C0', imageIndex: 0, stock: 22 }],
    stock: 22,
    isTrending: true,
    isBestseller: true,
    occasions: ['skincare-gift', 'everyday'],
    keywords: ['serum', 'niacinamide', 'glow', 'brightening', 'সিরাম', 'স্কিনকেয়ার', 'ALV-SK-201'],
    description:
      'ত্বকের স্বাভাবিক উজ্জ্বলতা ও আর্দ্রতা বজায় রাখতে সহায়ক ৫% নিয়াসিনামাইড, রোজহিপ ও হায়ালুরনিক অ্যাসিড সমৃদ্ধ হালকা ওজনের দৈনিক সিরাম।',
    volume: '৩০ মি.লি. (ফ্রস্টেড গ্লাস ড্রপার)',
    skinType: 'সব ধরনের ত্বকের জন্য (সংবেদনশীল ত্বক সহ)',
    ingredients:
      'Aqua, Niacinamide (5%), Glycerin, Rosa Canina Fruit Oil, Sodium Hyaluronate, Panthenol, Allantoin.',
    howToUse:
      'মুখ পরিষ্কার ও টোনিং করার পর ২–৩ ফোঁটা সিরাম ভেজা ত্বকে আলতো চাপ দিয়ে লাগান। এরপর ময়েশ্চারাইজার ও দিনের বেলায় সানস্ক্রিন ব্যবহার করুন।',
    benefits: ['ত্বকের আর্দ্রতা ধরে রাখতে সাহায্য করে', 'ত্বক কোমল ও মসৃণ রাখে', 'হালকা টেক্সচার দ্রুত মিশে যায়'],
    precautions: 'প্রথম ব্যবহারের আগে কানের পাশে প্যাচ টেস্ট করে নিন। সরাসরি চোখে লাগাবেন না।',
    authenticity: '১০০% অথেনটিক ও ডার্মাটোলজিক্যালি টেস্টেড ফর্মুলা (ব্যাচ নম্বর প্যাকিংয়ে মুদ্রিত)।',
    specifications: [
      { label: 'ভলিউম', value: '৩০ মি.লি. ড্রপার বোতল' },
      { label: 'মূল অ্যাক্টিভস', value: '৫% নিয়াসিনামাইড + রোজহিপ + হায়ালুরনিক অ্যাসিড' },
      { label: 'ত্বকের ধরন', value: 'সকল ধরনের ত্বক (সংবেদনশীল সহ)' },
    ],
    isNewArrival: true,
    relatedIds: ['prod-cleanser-hydra', 'prod-moisturizer-ceramide', 'prod-sunscreen-uv'],
  },
  {
    id: 'prod-cleanser-hydra',
    sku: 'ALV-SK-202',
    name: 'জেন্টল অ্যামিনো ফোমিং ফেসওয়াশ ও ক্লিনজার',
    brand: 'ALVINA Botanics',
    department: 'skincare',
    category: 'facewash',
    categoryLabel: 'ফেসওয়াশ ও ক্লিনজার',
    price: 690,
    originalPrice: 790,
    images: [STORE_IMAGES.cleanserCream, STORE_IMAGES.serum],
    sizes: ['১২০ মি.লি.'],
    stock: 30,
    occasions: ['everyday', 'skincare-gift'],
    keywords: ['face wash', 'cleanser', 'gentle', 'ফেসওয়াশ', 'ক্লিনজার', 'ALV-SK-202'],
    description:
      'ত্বকের প্রাকৃতিক আর্দ্রতা নষ্ট না করে ধুলাবালি ও অতিরিক্ত তেল পরিষ্কার করার জন্য pH-ব্যালেন্সড সালফেট-মুক্ত ক্লিনজার।',
    volume: '১২০ মি.লি.',
    skinType: 'স্বাভাবিক, শুষ্ক ও মিশ্র ত্বক',
    ingredients: 'Aqua, Cocamidopropyl Betaine, Sodium Cocoyl Glycinate, Centella Asiatica Extract, Chamomile Water.',
    howToUse:
      'সকাল ও রাতে ভেজা মুখে পরিমাণমতো নিয়ে ৩০ সেকেন্ড আলতোভাবে ম্যাসাজ করে পরিষ্কার পানিতে ধুয়ে ফেলুন।',
    benefits: ['সালফেট ও প্যারাবেন মুক্ত', 'মুখ ধোয়ার পর টানটান ভাব হয় না', 'দৈনিক ব্যবহারের উপযোগী'],
    precautions: 'ব্যবহারের পর ঠান্ডা ও শুষ্ক স্থানে রাখুন।',
    authenticity: 'ALVINA Botanics সিল-যুক্ত অরিজিনাল পণ্য।',
    relatedIds: ['prod-serum-glow', 'prod-moisturizer-ceramide', 'prod-sunscreen-uv'],
  },
  {
    id: 'prod-moisturizer-ceramide',
    sku: 'ALV-SK-203',
    name: 'সেরামাইড ব্যারিয়ার রিপেয়ার ময়েশ্চারাইজার',
    brand: 'ALVINA Botanics',
    department: 'skincare',
    category: 'moisturizer',
    categoryLabel: 'ময়েশ্চারাইজার',
    price: 980,
    originalPrice: 1150,
    images: [STORE_IMAGES.cleanserCream, STORE_IMAGES.sunscreen],
    sizes: ['৫০ গ্রাম'],
    stock: 19,
    isTrending: true,
    occasions: ['everyday', 'skincare-gift'],
    keywords: ['moisturizer', 'cream', 'ceramide', 'night cream', 'ময়েশ্চারাইজার', 'ক্রিম', 'ALV-SK-203'],
    description:
      'ত্বকের সুরক্ষা স্তর (Skin Barrier) সুস্থ ও হাইড্রেটেড রাখতে সেরামাইড ও স্কোয়ালেন সমৃদ্ধ অয়েল-ফ্রি জেল-ক্রিম ময়েশ্চারাইজার।',
    volume: '৫০ গ্রাম সিরামিক জার',
    skinType: 'শুষ্ক, স্বাভাবিক ও সংবেদনশীল ত্বক',
    ingredients: 'Aqua, Squalane, Ceramide NP, Ceramide AP, Shea Butter Esters, Vitamin E.',
    howToUse: 'সিরাম ব্যবহারের পর পরিমাণমতো ক্রিম নিয়ে মুখ ও গলায় আলতো করে লাগান।',
    benefits: ['দীর্ঘক্ষণ আর্দ্রতা ধরে রাখে', 'চিটচিটে ভাবহীন হালকা ফিনিশ', 'সকাল ও রাত উভয় রুটিনে ব্যবহারযোগ্য'],
    precautions: 'ত্বকে কোনো অস্বস্তি হলে ব্যবহার বন্ধ করুন।',
    authenticity: '১০০% অথেনটিক সিলড জার।',
    relatedIds: ['prod-cleanser-hydra', 'prod-serum-glow', 'prod-sunscreen-uv'],
  },
  {
    id: 'prod-sunscreen-uv',
    sku: 'ALV-SK-204',
    name: 'ডেইলি সিল্ক SPF 50+ PA++++ সানস্ক্রিন',
    brand: 'ALVINA Botanics',
    department: 'skincare',
    category: 'sunscreen',
    categoryLabel: 'সানস্ক্রিন',
    price: 850,
    originalPrice: 990,
    images: [STORE_IMAGES.sunscreen, STORE_IMAGES.hero],
    sizes: ['৫০ মি.লি.'],
    stock: 26,
    isBestseller: true,
    occasions: ['everyday', 'office', 'skincare-gift'],
    keywords: ['sunscreen', 'spf', 'uv', 'sunblock', 'সানস্ক্রিন', 'ALV-SK-204'],
    description:
      'কোনো হোয়াইট কাস্ট ছাড়াই UVA ও UVB রশ্মি থেকে ত্বককে সুরক্ষা দিতে সহায়ক হাইব্রিড জেল-ক্রিম সানস্ক্রিন।',
    volume: '৫০ মি.লি.',
    skinType: 'সব ধরনের ত্বক (তৈলাক্ত ত্বক সহ)',
    ingredients:
      'Aqua, Ethylhexyl Methoxycinnamate, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine, Aloe Barbadensis Leaf Juice.',
    howToUse: 'রোদে বের হওয়ার ১৫–২০ মিনিট আগে দুই আঙুল পরিমাণ সানস্ক্রিন মুখ ও গলায় লাগান।',
    benefits: ['হোয়াইট কাস্ট মুক্ত', 'ঘাম ও আর্দ্রতা সহনশীল', 'মেকআপের নিচে সহজে বসে যায়'],
    precautions: 'বাইরে দীর্ঘক্ষণ থাকলে প্রতি ২–৩ ঘণ্টা পর পুনরায় লাগান।',
    authenticity: 'অফিশিয়াল সিল-প্যাকড ALVINA Botanics পণ্য।',
    isNewArrival: true,
    relatedIds: ['prod-cleanser-hydra', 'prod-serum-glow', 'prod-lipcare-rose'],
  },
  {
    id: 'prod-lipcare-rose',
    sku: 'ALV-SK-205',
    name: 'রোজ বাটার পেপটাইড লিপ বাম',
    brand: 'ALVINA Botanics',
    department: 'skincare',
    category: 'lipcare',
    categoryLabel: 'লিপ কেয়ার',
    price: 390,
    images: [STORE_IMAGES.sunscreen, STORE_IMAGES.serum],
    sizes: ['৪.৫ গ্রাম'],
    stock: 35,
    occasions: ['everyday', 'skincare-gift'],
    keywords: ['lip balm', 'lip care', 'rose', 'লিপ বাম', 'ঠোঁট', 'ALV-SK-205'],
    description:
      'শিয়া বাটার, জোজোবা অয়েল ও প্রাকৃতিক রোজ এক্সট্র্যাক্ট সমৃদ্ধ নরম ঠোঁটের জন্য পুষ্টিকর লিপ বাম।',
    volume: '৪.৫ গ্রাম',
    skinType: 'সব ধরনের ঠোঁটের জন্য',
    ingredients: 'Butyrospermum Parkii Butter, Simmondsia Chinensis Seed Oil, Tocopherol, Rosa Damascena Extract.',
    howToUse: 'প্রয়োজন অনুযায়ী দিনে ও রাতে ঘুমানোর আগে ঠোঁটে ব্যবহার করুন।',
    benefits: ['ফাটা ও শুষ্ক ঠোঁট নরম রাখে', 'প্রাকৃতিক হালকা গোলাপি আভা'],
    precautions: 'অতিরিক্ত তাপে রাখবেন না।',
    authenticity: 'ALVINA Botanics গ্যারান্টিযুক্ত অরিজিনাল।',
    relatedIds: ['prod-sunscreen-uv', 'prod-moisturizer-ceramide'],
  },
  {
    id: 'prod-toner-bright',
    sku: 'ALV-SK-206',
    name: 'রাইস ওয়াটার ও রোজ হাইড্রেটিং টোনার',
    brand: 'ALVINA Botanics',
    department: 'skincare',
    category: 'brightening',
    categoryLabel: 'টোনার ও ব্রাইটেনিং',
    price: 760,
    originalPrice: 890,
    images: [STORE_IMAGES.serum, STORE_IMAGES.sunscreen],
    sizes: ['১৫০ মি.লি.'],
    stock: 14,
    occasions: ['skincare-gift', 'everyday'],
    keywords: ['toner', 'brightening', 'rice water', 'টোনার', 'ব্রাইটেনিং', 'ALV-SK-206'],
    description:
      'মুখ ধোয়ার পর ত্বকের pH ভারসাম্য ফিরিয়ে আনতে অ্যালকোহল-মুক্ত রাইস ফার্মেন্ট ও গোলাপজল ভিত্তিক টোনার।',
    volume: '১৫০ মি.লি.',
    skinType: 'সব ধরনের ত্বক',
    ingredients: 'Rosa Damascena Flower Water, Oryza Sativa (Rice) Extract, Glycerin, Betaine.',
    howToUse: 'ক্লিনজিংয়ের পর হাতে বা কটন প্যাডে নিয়ে মুখে আলতো করে লাগান।',
    benefits: ['অ্যালকোহল ও সুগন্ধি মুক্ত', 'তাৎক্ষণিক ফ্রেশ ও হাইড্রেটেড অনুভূতি'],
    precautions: 'ব্যবহারের আগে প্যাচ টেস্ট করুন।',
    authenticity: '১০০% অথেনটিক ALVINA Botanics।',
    isMembersOnly: true,
    relatedIds: ['prod-cleanser-hydra', 'prod-serum-glow'],
  },
];

const PRODUCT_EN_OVERRIDES: Record<string, Partial<AlvinaProduct>> = {
  'prod-lemon-angrakha': {
    name: 'Lemon Cotton Angrakha Kurti',
    categoryLabel: 'Angrakha Kurti',
    description:
      'Breezy premium combed cotton voile kurti featuring fine white chikan embroidery. Designed for all-day comfort in Bangladesh weather.',
    fabric: '100% Premium Combed Cotton Voile',
    careInstructions: 'Hand wash in mild detergent and dry in shade.',
    colors: ['Pastel Lemon', 'Cream Ivory'],
    specifications: [
      { label: 'Fabric', value: '100% Combed Cotton Voile' },
      { label: 'Craft', value: 'Chikan Thread Embroidery' },
      { label: 'Fit', value: 'Regular A-line Fit' },
    ],
  },
  'prod-ivory-pant': {
    name: 'Ivory Straight Cotton Pant',
    categoryLabel: 'Pant',
    description: 'Versatile straight-cut pant with soft elastic waistband and side pockets to pair with every kurti.',
    fabric: 'Breathable Cotton-Linen Blend',
    careInstructions: 'Machine wash gentle at 30°C.',
    colors: ['Ivory'],
  },
  'prod-lemon-dupatta': {
    name: 'Organza Embroidered Dupatta',
    categoryLabel: 'Dupatta',
    description: '2.5-meter silk-organza dupatta finished with scalloped edges and delicate floral needlework.',
    fabric: 'Silk Organza',
    careInstructions: 'Dry clean or gentle cold hand wash.',
    colors: ['Dusty Rose', 'Ivory'],
  },
  'prod-rose-anarkali': {
    name: 'Dusty Rose Embroidered Anarkali',
    categoryLabel: 'Anarkali',
    description:
      '16-panel festive georgette anarkali adorned with antique gold zari & micro-sequin work, paired with pant & scalloped organza dupatta.',
    fabric: 'Pure Georgette with Soft Crepe Lining',
    careInstructions: 'Dry clean recommended.',
    colors: ['Dusty Rose'],
    specifications: [
      { label: 'Set Includes', value: '3-Piece (Anarkali + Pant + Organza Dupatta)' },
      { label: 'Flare', value: '120-inch Full Flare' },
      { label: 'Occasion', value: 'Eid, Party & Wedding' },
    ],
  },
  'prod-ivory-muslin-sharee': {
    name: 'Handloom Jamdani Muslin Sharee',
    categoryLabel: 'Muslin & Sharee',
    description:
      'Traditional artisan-woven half-silk muslin sharee featuring rose-gold zari border and unstitched blouse piece.',
    fabric: 'Half-Silk Dhakai Muslin (12 Haat + Blouse Piece)',
    careInstructions: 'Dry clean only and store wrapped in muslin.',
    colors: ['Ivory Gold'],
  },
  'prod-taupe-coord': {
    name: 'Taupe Linen Tunic & Trouser Co-ord',
    categoryLabel: 'Co-ord Set',
    description:
      'Relaxed European linen-cotton relaxed-fit tunic and wide-leg trouser set tailored for workdays & travel.',
    fabric: '70% Linen 30% Organic Cotton',
    careInstructions: 'Steam or iron at medium heat.',
    colors: ['Taupe Beige'],
  },
  'prod-bone-kaftan': {
    name: 'Bone Block-Print Khadi Kaftan',
    categoryLabel: 'Kaftan & Khadi',
    description: 'Handspun Cumilla khadi cotton kaftan finished with botanical wooden block print & handmade tassels.',
    fabric: '100% Handspun Khadi Cotton',
    careInstructions: 'Cold wash separately; dry in shade.',
    colors: ['Bone White'],
  },
  'prod-plum-koti-set': {
    name: 'Berry-Rose Embroidered Koti & Kurti',
    categoryLabel: 'Koti Kurti',
    description: 'Ivory silk-cotton kurti layered with a detachable gold-zari embroidered berry-rose micro-velvet koti.',
    fabric: 'Silk Cotton Kurti + Micro-Velvet Koti',
    careInstructions: 'Dry clean koti; cold wash kurti.',
    colors: ['Ivory & Berry Rose'],
  },
  'prod-sage-kurti': {
    name: 'Sage Green Botanical Print Kurti Set',
    categoryLabel: 'Kurti',
    description: 'Lightweight everyday soft voile cotton kurti featuring botanical floral screen print and matching cotton dupatta.',
    fabric: '100% Soft Voile Cotton',
    careInstructions: 'Gentle machine wash.',
    colors: ['Sage Green'],
  },
  'prod-black-festive': {
    name: 'Black Muslin Zardozi Festive Gown',
    categoryLabel: 'Anarkali',
    description:
      'Evening-ready pure black muslin flared gown accented with silver-rose zardozi craftsmanship and sheer dupatta.',
    fabric: 'Pure Black Muslin with Satin Lining',
    careInstructions: 'Professional dry clean only.',
    colors: ['Jet Black', 'Dusty Rose'],
  },
  'prod-serum-glow': {
    name: 'Niacinamide & Rosehip Radiance Serum',
    categoryLabel: 'Serum',
    description:
      'Lightweight daily serum formulated with 5% Niacinamide, Rosehip Oil, and Hyaluronic Acid for balanced hydration and glow.',
    volume: '30 ml (Frosted Glass Dropper)',
    skinType: 'All Skin Types (Including Sensitive)',
    howToUse: 'Apply 2–3 drops onto damp skin after cleansing. Follow with moisturizer and SPF.',
    benefits: ['Supports lasting hydration', 'Refines skin texture', 'Fast-absorbing non-sticky finish'],
    precautions: 'Patch test before first use. Avoid direct eye contact.',
    authenticity: '100% Authentic & Dermatologically Tested.',
    colors: ['Frosted Rose Glass'],
    specifications: [
      { label: 'Volume', value: '30 ml Dropper Bottle' },
      { label: 'Key Actives', value: '5% Niacinamide + Rosehip + Hyaluronic Acid' },
      { label: 'Skin Type', value: 'All Skin Types' },
    ],
  },
  'prod-cleanser-hydra': {
    name: 'Gentle Amino Foaming Cleanser',
    categoryLabel: 'Facewash & Cleanser',
    description:
      'pH-balanced sulfate-free amino acid cleanser with Centella Asiatica that removes impurities without stripping moisture.',
    volume: '120 ml',
    skinType: 'Normal, Dry & Combination Skin',
    howToUse: 'Massage gently onto damp face for 30 seconds morning and night, then rinse.',
    benefits: ['Sulfate & Paraben free', 'Zero tight after-feel', 'Daily gentle cleansing'],
    precautions: 'Store in a cool, dry place.',
    authenticity: 'Sealed Original ALVINA Botanics Formula.',
  },
  'prod-moisturizer-ceramide': {
    name: 'Ceramide Barrier Repair Moisturizer',
    categoryLabel: 'Moisturizer',
    description: 'Oil-free gel-cream enriched with Ceramides NP/AP and Squalane to strengthen and soothe the skin barrier.',
    volume: '50 g Ceramic Jar',
    skinType: 'Dry, Normal & Sensitive Skin',
    howToUse: 'Smooth evenly over face and neck after serum application.',
    benefits: ['Locks in moisture', 'Lightweight non-greasy finish', 'AM & PM friendly'],
    precautions: 'Discontinue if irritation occurs.',
    authenticity: '100% Authentic Sealed Jar.',
  },
  'prod-sunscreen-uv': {
    name: 'Daily Silk SPF 50+ PA++++ Sunscreen',
    categoryLabel: 'Sunscreen',
    description:
      'Zero white-cast hybrid gel-cream sunscreen offering broad-spectrum UVA & UVB protection under humid conditions.',
    volume: '50 ml',
    skinType: 'All Skin Types (Oily-Skin Friendly)',
    howToUse: 'Apply generously 15–20 minutes before sun exposure. Reapply every 2–3 hours.',
    benefits: ['Zero white cast', 'Sweat & humidity resistant', 'Layers cleanly under makeup'],
    precautions: 'Reapply after heavy sweating or swimming.',
    authenticity: 'Official Sealed ALVINA Botanics.',
  },
  'prod-lipcare-rose': {
    name: 'Rose Butter Peptide Lip Balm',
    categoryLabel: 'Lip Care',
    description: 'Nourishing lip treatment crafted with Shea Butter, Jojoba Oil, and Damask Rose extract.',
    volume: '4.5 g',
    skinType: 'All Lip Types',
    howToUse: 'Apply throughout the day and overnight as needed.',
    benefits: ['Softens dry, chapped lips', 'Subtle natural rosy tint'],
    precautions: 'Keep away from direct heat.',
    authenticity: 'Guaranteed Original ALVINA Botanics.',
  },
  'prod-toner-bright': {
    name: 'Rice Water & Rose Hydrating Toner',
    categoryLabel: 'Toner & Brightening',
    description: 'Alcohol-free soothing rice ferment and rosewater essence toner to rebalance pH and prep skin after cleansing.',
    volume: '150 ml',
    skinType: 'All Skin Types',
    howToUse: 'Pat gently onto cleansed face with palms or cotton pad.',
    benefits: ['Alcohol & fragrance free', 'Instant refreshing hydration'],
    precautions: 'Perform a patch test prior to regular use.',
    authenticity: '100% Authentic ALVINA Botanics.',
  },
};

export const INITIAL_LOOKS: LookBundle[] = [
  {
    id: 'look-1',
    name: 'লেমন সুতি আঙ্গরখা সেট',
    subtitle: 'হালকা ভয়েল সুতি ও চিকন কাজের থ্রি-পিস',
    image: STORE_IMAGES.lemonAngrakha,
    allowIndividualPurchase: true,
    bundleDiscountPercent: 10,
    items: [
      { id: 'l1-kurti', productId: 'prod-lemon-angrakha', brand: 'ALVINA Atelier', title: 'লেমন সুতি আঙ্গরখা কুর্তি', price: 1650, originalPrice: 1950, kind: 'angarkha', crop: '50% 35%', sizes: ['S', 'M', 'L', 'XL', 'XXL'], image: STORE_IMAGES.lemonAngrakha },
      { id: 'l1-dupatta', productId: 'prod-lemon-dupatta', brand: 'ALVINA Atelier', title: 'অরগাঞ্জা এমব্রয়ডারি দুপাট্টা', price: 490, kind: 'dupatta', crop: '35% 58%', sizes: ['Free Size'], image: STORE_IMAGES.lemonAngrakha },
      { id: 'l1-pant', productId: 'prod-ivory-pant', brand: 'ALVINA Basics', title: 'আইভরি স্ট্রেইট কটন প্যান্ট', price: 580, originalPrice: 680, kind: 'pant', crop: '50% 82%', sizes: ['S', 'M', 'L', 'XL', 'XXL'], image: STORE_IMAGES.lemonAngrakha },
    ],
  },
  {
    id: 'look-2',
    name: 'ডাস্টি রোজ উৎসব আনারকলি',
    subtitle: 'স্ক্যালপড ওড়না ও সূক্ষ্ম জরির কাজের সম্পূর্ণ সেট (শুধুমাত্র বান্ডেল)',
    image: STORE_IMAGES.roseAnarkali,
    allowIndividualPurchase: false,
    bundleDiscountPercent: 12,
    items: [
      { id: 'l2-anarkali', productId: 'prod-rose-anarkali', brand: 'ALVINA Couture', title: 'ডাস্টি রোজ এমব্রয়ডারি আনারকলি', price: 3450, originalPrice: 4100, kind: 'anarkali', crop: '50% 42%', sizes: ['S', 'M', 'L', 'XL'], image: STORE_IMAGES.roseAnarkali },
      { id: 'l2-dupatta', productId: 'prod-lemon-dupatta', brand: 'ALVINA Couture', title: 'স্ক্যালপড রোজ অরগাঞ্জা দুপাট্টা', price: 690, kind: 'dupatta', crop: '64% 55%', sizes: ['Free Size'], image: STORE_IMAGES.roseAnarkali },
    ],
  },
  {
    id: 'look-3',
    name: 'আইভরি জামদানি মসলিন',
    subtitle: 'তাঁতে বোনা রোজ-গোল্ড পাড়ের ঐতিহ্যবাহী শাড়ি ও সান-প্রোটেকশন সেট',
    image: STORE_IMAGES.ivorySharee,
    allowIndividualPurchase: false,
    bundleDiscountPercent: 10,
    items: [
      { id: 'l3-sharee', productId: 'prod-ivory-muslin-sharee', brand: 'ALVINA Heritage', title: 'হ্যান্ডলুম জামদানি মসলিন শাড়ি', price: 4850, originalPrice: 5500, kind: 'sharee', crop: '50% 45%', sizes: ['Free Size'], image: STORE_IMAGES.ivorySharee },
      { id: 'l3-sunscreen', productId: 'prod-sunscreen-uv', brand: 'ALVINA Botanics', title: 'ডেইলি সিল্ক SPF 50+ সানস্ক্রিন', price: 850, originalPrice: 990, kind: 'sunscreen', crop: '50% 50%', sizes: ['৫০ মি.লি.'], image: STORE_IMAGES.sunscreen },
    ],
  },
  {
    id: 'look-4',
    name: 'টপ লিনেন অফিস কো-অর্ড',
    subtitle: 'ব্রিদেবল ইউরোপিয়ান লিনেন টু-পিস ও ডেইলি লিপ কেয়ার',
    image: STORE_IMAGES.taupeCoord,
    allowIndividualPurchase: true,
    bundleDiscountPercent: 10,
    items: [
      { id: 'l4-coord', productId: 'prod-taupe-coord', brand: 'ALVINA Studio', title: 'টপ লিনেন টিউনিক ও ট্রাউজার', price: 2150, originalPrice: 2450, kind: 'coord', crop: '50% 35%', sizes: ['S', 'M', 'L', 'XL'], image: STORE_IMAGES.taupeCoord },
      { id: 'l4-lip', productId: 'prod-lipcare-rose', brand: 'ALVINA Botanics', title: 'রোজ বাটার পেপটাইড লিপ বাম', price: 390, kind: 'lipcare', crop: '50% 50%', sizes: ['৪.৫ গ্রাম'], image: STORE_IMAGES.sunscreen },
    ],
  },
  {
    id: 'look-5',
    name: 'বোন ব্লক-প্রিন্ট খাদি কাফতান',
    subtitle: 'আরামদায়ক খাঁটি খাদি ও হ্যান্ড-ব্লক',
    image: STORE_IMAGES.boneKaftan,
    allowIndividualPurchase: false,
    bundleDiscountPercent: 10,
    items: [
      { id: 'l5-kaftan', productId: 'prod-bone-kaftan', brand: 'ALVINA Craft', title: 'বোন ব্লক-প্রিন্ট খাদি কাফতান', price: 1890, kind: 'kaftan', crop: '50% 35%', sizes: ['S', 'M', 'L', 'XL', 'Free Size'], image: STORE_IMAGES.boneKaftan },
      { id: 'l5-pant', productId: 'prod-ivory-pant', brand: 'ALVINA Basics', title: 'আইভরি কটন স্লিপ প্যান্ট', price: 580, kind: 'pant', crop: '50% 80%', sizes: ['S', 'M', 'L', 'XL'], image: STORE_IMAGES.boneKaftan },
    ],
  },
  {
    id: 'look-6',
    name: 'বেরি-রোজ কোটি কুর্তি সেট',
    subtitle: 'হাতে এমব্রয়ডারি করা ভেলভেট কোটি ও কুর্তি',
    image: STORE_IMAGES.plumKoti,
    allowIndividualPurchase: false,
    bundleDiscountPercent: 10,
    items: [
      { id: 'l6-koti', productId: 'prod-plum-koti-set', brand: 'ALVINA Couture', title: 'বেরি-রোজ এমব্রয়ডারি কোটি ও কুর্তি', price: 2650, originalPrice: 3100, kind: 'koti', crop: '50% 32%', sizes: ['S', 'M', 'L', 'XL'], image: STORE_IMAGES.plumKoti },
      { id: 'l6-pant', productId: 'prod-ivory-pant', brand: 'ALVINA Basics', title: 'আইভরি সিগারেট প্যান্ট', price: 580, originalPrice: 680, kind: 'pant', crop: '50% 72%', sizes: ['S', 'M', 'L', 'XL', 'XXL'], image: STORE_IMAGES.plumKoti },
    ],
  },
  {
    id: 'look-7',
    name: 'সেজ গ্রিন স্ক্রিন-প্রিন্ট কুর্তি',
    subtitle: 'প্রতিদিনের জন্য স্নিগ্ধ সুতি কুর্তি ও পালাজ্জো',
    image: STORE_IMAGES.sageKurti,
    allowIndividualPurchase: true,
    bundleDiscountPercent: 10,
    items: [
      { id: 'l7-kurti', productId: 'prod-sage-kurti', brand: 'ALVINA Everyday', title: 'সেজ গ্রিন স্ক্রিন-প্রিন্ট কুর্তি', price: 1380, originalPrice: 1600, kind: 'kurti', crop: '45% 40%', sizes: ['S', 'M', 'L', 'XL', 'XXL'], image: STORE_IMAGES.sageKurti },
      { id: 'l7-pant', productId: 'prod-ivory-pant', brand: 'ALVINA Basics', title: 'সাদা সুতি পালাজ্জো প্যান্ট', price: 580, kind: 'pant', crop: '48% 82%', sizes: ['S', 'M', 'L', 'XL'], image: STORE_IMAGES.sageKurti },
    ],
  },
  {
    id: 'look-8',
    name: 'ব্ল্যাক মসলিন জারদৌসি গাউন',
    subtitle: 'সন্ধ্যার আভিজাত্য ও রেডিয়েন্স সিরাম পেয়ার',
    image: STORE_IMAGES.blackFestive,
    allowIndividualPurchase: false,
    bundleDiscountPercent: 12,
    items: [
      { id: 'l8-festive', productId: 'prod-black-festive', brand: 'ALVINA Couture', title: 'ব্ল্যাক মসলিন জারদৌসি উৎসব গাউন', price: 4450, originalPrice: 5200, kind: 'anarkali', crop: '50% 42%', sizes: ['S', 'M', 'L', 'XL'], image: STORE_IMAGES.blackFestive },
      { id: 'l8-serum', productId: 'prod-serum-glow', brand: 'ALVINA Botanics', title: 'রোজহিপ রেডিয়েন্স সিরাম', price: 1150, originalPrice: 1350, kind: 'serum', crop: '50% 50%', sizes: ['৩০ মি.লি.'], image: STORE_IMAGES.serum },
    ],
  },
];

const LOOK_EN_OVERRIDES: Record<string, { name: string; subtitle: string; items: Record<string, string> }> = {
  'look-1': { name: 'Lemon Cotton Angrakha Set', subtitle: 'Breezy cotton voile three-piece with chikan craft', items: { 'l1-kurti': 'Lemon Cotton Angrakha Kurti', 'l1-dupatta': 'Organza Embroidered Dupatta', 'l1-pant': 'Ivory Straight Cotton Pant' } },
  'look-2': { name: 'Dusty Rose Festive Anarkali', subtitle: 'Scalloped dupatta & zari embroidery set (Bundle Only)', items: { 'l2-anarkali': 'Dusty Rose Embroidered Anarkali', 'l2-dupatta': 'Scalloped Rose Organza Dupatta' } },
  'look-3': { name: 'Ivory Jamdani Muslin Edit', subtitle: 'Handloom muslin sharee paired with daily UV protection', items: { 'l3-sharee': 'Handloom Jamdani Muslin Sharee', 'l3-sunscreen': 'Daily Silk SPF 50+ Sunscreen' } },
  'look-4': { name: 'Taupe Linen Office Co-ord', subtitle: 'Breathable European linen co-ord & lip care duo', items: { 'l4-coord': 'Taupe Linen Tunic & Trouser', 'l4-lip': 'Rose Butter Peptide Lip Balm' } },
  'look-5': { name: 'Bone Block-Print Khadi Kaftan', subtitle: 'Hand-block printed pure khadi cotton ensemble', items: { 'l5-kaftan': 'Bone Block-Print Khadi Kaftan', 'l5-pant': 'Ivory Cotton Slip Pant' } },
  'look-6': { name: 'Berry-Rose Koti Kurti Set', subtitle: 'Hand-embroidered velvet koti & kurti bundle', items: { 'l6-koti': 'Berry-Rose Embroidered Koti & Kurti', 'l6-pant': 'Ivory Straight Pant' } },
  'look-7': { name: 'Sage Botanical Everyday Look', subtitle: 'Soft screen-print voile kurti & relaxed pant', items: { 'l7-kurti': 'Sage Botanical Print Kurti', 'l7-pant': 'White Cotton Palazzo Pant' } },
  'look-8': { name: 'Black Muslin Zardozi Gown', subtitle: 'Evening glamour paired with radiance serum', items: { 'l8-festive': 'Black Muslin Zardozi Gown', 'l8-serum': 'Rosehip Radiance Serum' } },
};

export const INITIAL_OFFERS: OfferBanner[] = [
  {
    id: 'offer-public-festive',
    title: 'মেগা উৎসব সেল — সকল ড্রেসে ১০% ছাড়',
    subtitle: 'সবার জন্য উন্মুক্ত! ন্যূনতম ৳১,৫০০ অর্ডারে ALVINA10 কুপনে ১০% সাশ্রয়।',
    badge: 'ডিসকাউন্ট অফার',
    type: 'public',
    couponCode: 'ALVINA10',
    minOrder: 1500,
    discountLabel: '১০% পর্যন্ত ছাড়',
    filterDepartment: 'dress',
    filterOccasion: 'eid',
    expiresAt: '2027-06-30T23:59:59Z',
    bannerImage: STORE_IMAGES.roseAnarkali,
  },
  {
    id: 'offer-skincare-bundle',
    title: 'স্কিনকেয়ার রুটিন স্পেশাল — ৳২০০ ছাড়',
    subtitle: 'ক্লিনজার, সিরাম, ময়েশ্চারাইজার ও সানস্ক্রিনে লগইন ছাড়াই সরাসরি ডিসকাউন্ট।',
    badge: 'বিশেষ ছাড়',
    type: 'public',
    couponCode: 'GLOW200',
    minOrder: 1600,
    discountLabel: '৳২০০ ছাড়',
    filterDepartment: 'skincare',
    filterOccasion: 'skincare-gift',
    expiresAt: '2027-08-31T23:59:59Z',
    bannerImage: STORE_IMAGES.serum,
  },
  {
    id: 'offer-welcome',
    title: 'নতুন মেম্বার প্রথম অর্ডার — ৳১০০ ছাড়',
    subtitle: 'অ্যাকাউন্ট তৈরি করলেই প্রথম অর্ডারে (ন্যূনতম ৳১,০০০) ৳১০০ তাৎক্ষণিক ডিসকাউন্ট!',
    badge: 'মেম্বার এক্সক্লুসিভ',
    type: 'member',
    couponCode: 'WELCOME100',
    minOrder: 1000,
    discountLabel: '৳১০০ ছাড়',
    filterDepartment: 'all',
    expiresAt: '2027-12-31T23:59:59Z',
    bannerImage: STORE_IMAGES.hero,
  },
  {
    id: 'offer-member-freedelivery',
    title: 'মেম্বার ফ্রি ডেলিভারি ও আর্লি অ্যাক্সেস',
    subtitle: 'লগইনকৃত মেম্বারদের জন্য ৳১,৮০০+ অর্ডারে ফ্রি ডেলিভারি এবং নতুন কালেকশনে আর্লি অ্যাক্সেস।',
    badge: 'শুধুমাত্র মেম্বার',
    type: 'member',
    couponCode: 'FREESHIP',
    minOrder: 1800,
    discountLabel: 'ফ্রি ডেলিভারি',
    filterDepartment: 'all',
    expiresAt: '2027-12-31T23:59:59Z',
    bannerImage: STORE_IMAGES.ivorySharee,
  },
  {
    id: 'offer-birthday-campaign',
    title: 'জন্মদিন ও বিবাহবার্ষিকী স্পেশাল ১৫% গিফট অফার',
    subtitle: 'প্রোফাইলে জন্মদিন বা বিবাহবার্ষিকী যোগ করলে বিশেষ দিনে পাবেন এক্সক্লুসিভ গিফট কুপন।',
    badge: 'পার্সোনালাইজড মেম্বার অফার',
    type: 'member',
    couponCode: 'VIPCELEBRATE',
    minOrder: 2000,
    discountLabel: '১৫% ছাড়',
    filterDepartment: 'all',
    filterOccasion: 'birthday',
    expiresAt: '2027-12-31T23:59:59Z',
    bannerImage: STORE_IMAGES.plumKoti,
  },
];

const OFFER_EN_OVERRIDES: Record<string, { title: string; subtitle: string; badge: string; discountLabel: string }> = {
  'offer-public-festive': { title: 'Mega Festive Sale — 10% Off Dresses', subtitle: 'Open for all! Save 10% on min. ৳1,500 order with ALVINA10.', badge: 'Discount Offer', discountLabel: 'Up to 10% Off' },
  'offer-skincare-bundle': { title: 'Skincare Routine Special — ৳200 Off', subtitle: 'Direct savings on serums, cleansers, moisturizers & sunscreens.', badge: 'Special Deal', discountLabel: '৳200 Off' },
  'offer-welcome': { title: 'New Member First Order — ৳100 Off', subtitle: 'Sign up free & save ৳100 on your first order (min. ৳1,000).', badge: 'Member Exclusive', discountLabel: '৳100 Off' },
  'offer-member-freedelivery': { title: 'Member Free Delivery & Early Access', subtitle: 'Enjoy free shipping on ৳1,800+ orders for logged-in members.', badge: 'Members Only', discountLabel: 'Free Delivery' },
  'offer-birthday-campaign': { title: 'Birthday & Anniversary 15% Gift Offer', subtitle: 'Add your birthday or anniversary in profile to unlock exclusive savings.', badge: 'Member Gift', discountLabel: '15% Off' },
};

export const INITIAL_COUPONS: StoreCoupon[] = [
  { code: 'WELCOME100', title: 'নতুন অ্যাকাউন্ট ওয়েলকাম কুপন', description: 'ন্যূনতম ৳১,০০০ অর্ডারে ৳১০০ ছাড় (শুধুমাত্র লগইনকৃত মেম্বারদের জন্য)', type: 'fixed', value: 100, minOrder: 1000, membersOnly: true, usageLimitPerCustomer: 1, expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'ALVINA10', title: 'সবার জন্য ১০% উৎসব ডিসকাউন্ট', description: 'ন্যূনতম ৳১,৫০০ অর্ডারে ১০% ছাড় (সর্বোচ্চ ৳৫০০ পর্যন্ত)', type: 'percent', value: 10, minOrder: 1500, maxDiscount: 500, membersOnly: false, expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'GLOW200', title: 'স্কিনকেয়ার রুটিন কুপন', description: 'স্কিনকেয়ার পণ্যে ন্যূনতম ৳১,৬০০ অর্ডারে ৳২০০ ছাড়', type: 'fixed', value: 200, minOrder: 1600, department: 'skincare', membersOnly: false, expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'FREESHIP', title: 'মেম্বার ফ্রি ডেলিভারি কুপন', description: 'ন্যূনতম ৳১,৮০০ অর্ডারে ডেলিভারি চার্জ সম্পূর্ণ ফ্রি', type: 'free-delivery', value: 150, minOrder: 1800, membersOnly: true, expiresAt: '2027-12-31T23:59:59Z' },
  { code: 'VIPCELEBRATE', title: 'জন্মদিন ও বিবাহবার্ষিকী মেম্বার কুপন', description: 'ন্যূনতম ৳২,০০০ অর্ডারে ১৫% ছাড় (সর্বোচ্চ ৳৭০০ পর্যন্ত)', type: 'percent', value: 15, minOrder: 2000, maxDiscount: 700, membersOnly: true, usageLimitPerCustomer: 1, expiresAt: '2027-12-31T23:59:59Z' },
];

const COUPON_EN_OVERRIDES: Record<string, { title: string; description: string }> = {
  WELCOME100: { title: 'New Member Welcome Coupon', description: '৳100 off on orders ৳1,000+ (Logged-in members only)' },
  ALVINA10: { title: '10% Festive Discount for All', description: '10% off on orders ৳1,500+ (Up to ৳500 off)' },
  GLOW200: { title: 'Skincare Routine Coupon', description: '৳200 off on skincare orders ৳1,600+' },
  FREESHIP: { title: 'Member Free Delivery Coupon', description: 'Free delivery on orders ৳1,800+' },
  VIPCELEBRATE: { title: 'Birthday & Anniversary Coupon', description: '15% off on orders ৳2,000+ (Up to ৳700 off)' },
};

export const INITIAL_REVIEWS: StoreReview[] = [
  {
    id: 'rev-seed-1',
    productId: 'prod-rose-anarkali',
    authorName: 'ফারিহা রহমান',
    rating: 5,
    comment: 'ঈদের জন্য নিয়েছিলাম—অরগাঞ্জা দুপাট্টা আর ডাস্টি রোজ কালার ছবির চেয়েও বেশি সুন্দর!',
    verifiedPurchase: true,
    helpfulCount: 14,
    createdAt: '2026-03-14T10:20:00Z',
  },
  {
    id: 'rev-seed-2',
    productId: 'prod-serum-glow',
    authorName: 'নুসরাত জাহান তানহা',
    rating: 5,
    comment: '৫% নিয়াসিনামাইড সিরাম একদম চিটচিটে লাগে না। ২ সপ্তাহেই স্কিনে দারুণ গ্লো এসেছে।',
    verifiedPurchase: true,
    helpfulCount: 9,
    createdAt: '2026-03-19T14:45:00Z',
  },
  {
    id: 'rev-seed-3',
    productId: 'prod-lemon-angrakha',
    authorName: 'সাদিয়া আফরিন',
    rating: 5,
    comment: 'কাপড়টা অসম্ভব আরামদায়ক এবং সেলাই ফিনিশিং খুব নিখুঁত। অফিসে পরার জন্য পারফেক্ট।',
    verifiedPurchase: true,
    helpfulCount: 7,
    createdAt: '2026-03-22T09:10:00Z',
  },
  {
    id: 'rev-seed-4',
    productId: 'prod-sunscreen-uv',
    authorName: 'মেহজাবিন চৌধুরী',
    rating: 5,
    comment: 'হোয়াইট কাস্ট একদমই নেই। ঢাকার গরমেও সারাদিন ম্যাট ও ফ্রেশ থাকে।',
    verifiedPurchase: true,
    helpfulCount: 11,
    createdAt: '2026-03-25T16:30:00Z',
  },
];

export function formatTaka(amount: number, lang: StoreLanguage): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  return `৳${safe.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US')}`;
}

export function formatDate(dateStr: string, lang: StoreLanguage): string {
  try {
    return new Date(dateStr).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function isNotExpired(expiresAt: string): boolean {
  const ts = new Date(expiresAt).getTime();
  return Number.isNaN(ts) || ts > Date.now();
}

export interface ResolvedProductDiscount {
  hasDiscount: boolean;
  regularPrice: number;
  finalPrice: number;
  discountAmount: number;
  discountPercent: number;
  badgeText: string | null;
}

function parseScheduleTimestamp(raw: string | undefined, endOfDayIfDateOnly: boolean): number | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  const normalized =
    endOfDayIfDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T23:59:59.999`
      : /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T00:00:00.000`
      : trimmed;
  const ts = new Date(normalized).getTime();
  return Number.isNaN(ts) ? null : ts;
}

/**
 * Resolves active product discount status strictly from real pricing & schedule metadata.
 * Returns null badgeText and regularPrice when discount is absent, disabled, upcoming, or expired.
 */
export function resolveProductDiscount(
  product: Pick<
    AlvinaProduct,
    | 'price'
    | 'originalPrice'
    | 'discountType'
    | 'discountValue'
    | 'discountEnabled'
    | 'discountStartAt'
    | 'discountEndAt'
  >,
  nowMs: number = Date.now()
): ResolvedProductDiscount {
  const baseOriginal =
    typeof product.originalPrice === 'number' && product.originalPrice > product.price
      ? product.originalPrice
      : product.price;
  const candidatePrice = Math.max(0, Number(product.price) || 0);

  if (product.discountEnabled === false) {
    return {
      hasDiscount: false,
      regularPrice: baseOriginal,
      finalPrice: baseOriginal,
      discountAmount: 0,
      discountPercent: 0,
      badgeText: null,
    };
  }

  const startMs = parseScheduleTimestamp(product.discountStartAt, false);
  const endMs = parseScheduleTimestamp(product.discountEndAt, true);
  if (startMs !== null && nowMs < startMs) {
    return {
      hasDiscount: false,
      regularPrice: baseOriginal,
      finalPrice: baseOriginal,
      discountAmount: 0,
      discountPercent: 0,
      badgeText: null,
    };
  }
  if (endMs !== null && nowMs > endMs) {
    return {
      hasDiscount: false,
      regularPrice: baseOriginal,
      finalPrice: baseOriginal,
      discountAmount: 0,
      discountPercent: 0,
      badgeText: null,
    };
  }

  const hasValidReduction =
    typeof product.originalPrice === 'number' &&
    product.originalPrice > candidatePrice &&
    candidatePrice > 0;

  if (!hasValidReduction) {
    return {
      hasDiscount: false,
      regularPrice: candidatePrice,
      finalPrice: candidatePrice,
      discountAmount: 0,
      discountPercent: 0,
      badgeText: null,
    };
  }

  const regularPrice = Number(product.originalPrice);
  const finalPrice = candidatePrice;
  const discountAmount = Math.round(regularPrice - finalPrice);
  const discountPercent = Math.round(((regularPrice - finalPrice) / regularPrice) * 100);

  let badgeText: string;
  if (product.discountType === 'fixed') {
    badgeText = `৳${discountAmount.toLocaleString('en-US')} OFF`;
  } else if (discountPercent >= 1) {
    badgeText = `${discountPercent}% OFF`;
  } else if (discountAmount > 0) {
    badgeText = `৳${discountAmount.toLocaleString('en-US')} OFF`;
  } else {
    badgeText = 'SALE';
  }

  return {
    hasDiscount: true,
    regularPrice,
    finalPrice,
    discountAmount,
    discountPercent,
    badgeText,
  };
}

export function getLocalizedProduct(product: AlvinaProduct, lang: StoreLanguage): AlvinaProduct {
  if (lang === 'bn') return product;
  const over = PRODUCT_EN_OVERRIDES[product.id];
  if (!over) return product;
  return {
    ...product,
    name: over.name || product.name,
    categoryLabel: over.categoryLabel || product.categoryLabel,
    description: over.description || product.description,
    fabric: over.fabric ?? product.fabric,
    careInstructions: over.careInstructions ?? product.careInstructions,
    volume: over.volume ?? product.volume,
    skinType: over.skinType ?? product.skinType,
    howToUse: over.howToUse ?? product.howToUse,
    benefits: over.benefits ?? product.benefits,
    precautions: over.precautions ?? product.precautions,
    authenticity: over.authenticity ?? product.authenticity,
    colors: over.colors ?? product.colors,
    specifications: over.specifications ?? product.specifications,
  };
}

export function getLocalizedLook(look: LookBundle, lang: StoreLanguage): LookBundle {
  if (lang === 'bn') return look;
  const over = LOOK_EN_OVERRIDES[look.id];
  if (!over) return look;
  return {
    ...look,
    name: over.name,
    subtitle: over.subtitle,
    items: look.items.map((it) => ({
      ...it,
      title: over.items[it.id] || it.title,
    })),
  };
}

export function getLocalizedOffer(offer: OfferBanner, lang: StoreLanguage): OfferBanner {
  if (lang === 'bn') return offer;
  const over = OFFER_EN_OVERRIDES[offer.id];
  return over ? { ...offer, ...over } : offer;
}

export function getLocalizedCoupon(coupon: StoreCoupon, lang: StoreLanguage): StoreCoupon {
  if (lang === 'bn') return coupon;
  const over = COUPON_EN_OVERRIDES[coupon.code];
  return over ? { ...coupon, ...over } : coupon;
}

function guessProductDepartment(p: Product): 'dress' | 'skincare' {
  const txt = `${p.category || ''} ${p.subcategory || ''} ${p.name || ''} ${p.sku || ''}`.toLowerCase();
  if (
    p.productDivision === 'Skincare' ||
    p.mainDepartment === 'Skincare' ||
    p.mainDepartment === 'Makeup & Beauty' ||
    p.mainDepartment === 'Hair & Personal Care' ||
    txt.includes('serum') ||
    txt.includes('cleanser') ||
    txt.includes('facewash') ||
    txt.includes('sunscreen') ||
    txt.includes('moisturizer') ||
    txt.includes('toner') ||
    txt.includes('lip') ||
    txt.includes('skincare') ||
    txt.includes('beauty')
  ) {
    return 'skincare';
  }
  return 'dress';
}

function guessCategorySlug(p: Product, dept: 'dress' | 'skincare'): string {
  const txt = `${p.category || ''} ${p.subcategory || ''} ${p.name || ''}`.toLowerCase();
  if (dept === 'skincare') {
    if (txt.includes('serum')) return 'serum';
    if (txt.includes('cleanser') || txt.includes('face wash') || txt.includes('facewash')) return 'facewash';
    if (txt.includes('moisturizer') || txt.includes('cream')) return 'moisturizer';
    if (txt.includes('sunscreen') || txt.includes('spf')) return 'sunscreen';
    if (txt.includes('lip')) return 'lipcare';
    if (txt.includes('toner') || txt.includes('bright')) return 'brightening';
    return 'serum';
  }
  if (txt.includes('anarkali') || txt.includes('gown')) return 'anarkali';
  if (txt.includes('angrakha') || txt.includes('angarkha')) return 'angrakha';
  if (txt.includes('sharee') || txt.includes('saree') || txt.includes('muslin')) return 'sharee';
  if (txt.includes('coord') || txt.includes('co-ord')) return 'coord';
  if (txt.includes('kaftan') || txt.includes('khadi')) return 'kaftan';
  if (txt.includes('koti')) return 'koti';
  if (txt.includes('pant') || txt.includes('palazzo') || txt.includes('trouser')) return 'pant';
  if (txt.includes('dupatta') || txt.includes('orna')) return 'dupatta';
  return 'kurti';
}

function isValidStoreImageUrl(img?: string): img is string {
  if (!img || !img.trim()) return false;
  const trimmed = img.trim();
  return (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  );
}

function normalizeImageForErpProduct(p: Product, dept: 'dress' | 'skincare'): string[] {
  const raw = [p.image, p.hoverImage, ...(p.galleryImages || [])].filter(isValidStoreImageUrl);
  const validLocal = Array.from(new Set(raw));
  if (validLocal.length >= 1) return validLocal;
  return [dept === 'skincare' ? STORE_IMAGES.serum : STORE_IMAGES.lemonAngrakha];
}

function resolveErpProductPricing(
  p: Pick<Product, 'price' | 'offer' | 'discountType' | 'discountValue' | 'discountEnabled' | 'discountStartAt' | 'discountEndAt'>,
  fallbackOrigPrice?: number
): {
  price: number;
  originalPrice?: number;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountEnabled?: boolean;
  discountStartAt?: string;
  discountEndAt?: string;
} {
  const regPrice = Math.max(0, Number(p.price) || 0);
  const hasExplicitOffer = p.offer > 0 && p.offer < regPrice;
  const baseCandidate: AlvinaProduct = {
    id: '',
    sku: '',
    name: '',
    brand: '',
    department: 'dress',
    category: '',
    categoryLabel: '',
    price: hasExplicitOffer ? Number(p.offer) : regPrice,
    originalPrice: hasExplicitOffer ? regPrice : fallbackOrigPrice,
    discountType: p.discountType,
    discountValue: p.discountValue,
    discountEnabled: p.discountEnabled,
    discountStartAt: p.discountStartAt,
    discountEndAt: p.discountEndAt,
    images: [],
    sizes: [],
    stock: 0,
    description: '',
  };
  const resolved = resolveProductDiscount(baseCandidate);
  return {
    price: resolved.finalPrice > 0 ? resolved.finalPrice : regPrice,
    originalPrice: resolved.hasDiscount ? resolved.regularPrice : undefined,
    discountType: p.discountType,
    discountValue: p.discountValue,
    discountEnabled: p.discountEnabled,
    discountStartAt: p.discountStartAt,
    discountEndAt: p.discountEndAt,
  };
}

/**
 * Merges curated ALVINA catalog with live ERP products from Admin so ERP stock/price/new arrivals
 * stay synchronized while keeping all 16 signature storefront items intact.
 */
export function buildMergedStorefrontCatalog(erpProducts: Product[] = []): AlvinaProduct[] {
  const bySku = new Map<string, Product>();
  const hiddenSkus = new Set<string>();
  for (const p of erpProducts) {
    if (!p.sku) continue;
    const upper = p.sku.toUpperCase();
    if (p.status === 'Inactive' || p.status === 'Draft' || p.showOnWebsite === false) {
      hiddenSkus.add(upper);
      continue;
    }
    bySku.set(upper, p);
  }

  const mergedBase: AlvinaProduct[] = INITIAL_ALVINA_PRODUCTS.filter(
    (item) => !hiddenSkus.has(item.sku.toUpperCase())
  ).map((item) => {
    const match = bySku.get(item.sku.toUpperCase());
    if (!match) return item;
    bySku.delete(item.sku.toUpperCase());
    const pricing = resolveErpProductPricing(match, item.originalPrice);
    const adminGallery = Array.from(
      new Set([match.image, match.hoverImage, ...(match.galleryImages || [])].filter(isValidStoreImageUrl))
    );
    const explicitlyClearedHover =
      match.hoverImage === '' && (!match.galleryImages || match.galleryImages.length <= 1);
    const mergedImages =
      adminGallery.length >= 2
        ? adminGallery
        : adminGallery.length === 1
        ? explicitlyClearedHover
          ? [adminGallery[0]]
          : [adminGallery[0], ...item.images.filter((img) => img !== adminGallery[0])].slice(
              0,
              Math.max(2, item.images.length)
            )
        : item.images;

    return {
      ...item,
      erpId: match.id,
      name: match.name || item.name,
      images: mergedImages,
      price: pricing.price > 0 ? pricing.price : item.price,
      originalPrice: pricing.originalPrice,
      discountType: pricing.discountType,
      discountValue: pricing.discountValue,
      discountEnabled: pricing.discountEnabled,
      discountStartAt: pricing.discountStartAt,
      discountEndAt: pricing.discountEndAt,
      stock: typeof match.stock === 'number' ? match.stock : item.stock,
      sizes: match.sizes && match.sizes.length > 0 ? match.sizes : item.sizes,
      sizeStock: match.sizeStock || item.sizeStock,
      isTrending: match.isTrending ?? item.isTrending,
      isBestseller: match.isBestSeller ?? item.isBestseller,
      isNewArrival: match.isNewArrival ?? item.isNewArrival,
    };
  });

  // Append active ERP-added products that are visible on website & not duplicates
  for (const p of erpProducts) {
    if (p.status === 'Inactive' || p.status === 'Draft' || p.status === 'Out of stock') continue;
    if (p.showOnWebsite === false || p.homepageVisible === false) continue;
    if (p.sku && !bySku.has(p.sku.toUpperCase())) continue;
    const dept = guessProductDepartment(p);
    const cat = guessCategorySlug(p, dept);
    const pricing = resolveErpProductPricing(p);
    mergedBase.push({
      id: `erp-${p.id}`,
      erpId: p.id,
      sku: p.sku || `ALV-${p.id}`,
      name: p.name,
      brand: p.brand || (dept === 'skincare' ? 'ALVINA Botanics' : 'ALVINA Atelier'),
      department: dept,
      category: cat,
      categoryLabel: p.category || (dept === 'skincare' ? 'Skincare' : 'Dress'),
      price: pricing.price,
      originalPrice: pricing.originalPrice,
      discountType: pricing.discountType,
      discountValue: pricing.discountValue,
      discountEnabled: pricing.discountEnabled,
      discountStartAt: pricing.discountStartAt,
      discountEndAt: pricing.discountEndAt,
      images: normalizeImageForErpProduct(p, dept),
      sizes: p.sizes && p.sizes.length > 0 ? p.sizes : dept === 'skincare' ? ['Standard'] : ['S', 'M', 'L', 'XL'],
      sizeStock: p.sizeStock,
      stock: typeof p.stock === 'number' ? p.stock : 15,
      isTrending: Boolean(p.isTrending),
      isBestseller: Boolean(p.isBestSeller),
      isNewArrival: Boolean(p.isNewArrival),
      occasions: ['everyday'],
      keywords: [p.name, p.sku || '', p.category || '', p.subcategory || '', cat].filter(Boolean),
      description: p.shortDescription || p.description || `${p.name} — ALVINA signature collection.`,
      fabric: p.fabric,
      careInstructions: p.usageInstructions,
      skinType: p.skinType,
      ingredients: p.ingredients,
      howToUse: p.usageInstructions,
    });
  }

  return mergedBase;
}

export function buildReceivingBanks(erpAccounts: BankMfsAccount[] = []): ReceivingBank[] {
  const activeBanks = erpAccounts.filter(
    (a) => a.kind === 'Bank' && a.status === 'Active' && a.showOnWebsite !== false
  );
  if (activeBanks.length === 0) return STORE_PAYMENT_CONFIG.receivingBanks;
  return activeBanks.map((b) => ({
    id: b.id,
    shortCode: b.provider.slice(0, 6).toUpperCase(),
    bankName: b.provider,
    accountHolderName: b.accountTitle,
    accountNumber: b.accountNumber,
    branchName: b.branchAddress || b.branchOrType || 'Dhaka, Bangladesh',
    routingNumber: b.routingNumber || 'N/A',
    accountType: b.branchOrType || 'Current / Business Account',
    instructions:
      b.instructions ||
      'NPSB / BEFTN বা অ্যাপের মাধ্যমে ট্রান্সফার করার পর নিচের ফর্মে ট্রানজেকশন রেফারেন্স ও রসিদ জমা দিন।',
  }));
}

export function buildMergedOffers(erpCampaigns: WebsiteOfferCampaign[] = []): OfferBanner[] {
  const base = INITIAL_OFFERS.filter((o) => isNotExpired(o.expiresAt));
  if (!erpCampaigns || erpCampaigns.length === 0) return base;

  const activeErp = erpCampaigns.filter((c) => c.status === 'Active');
  const existingCodes = new Set(base.map((b) => (b.couponCode || '').toUpperCase()).filter(Boolean));
  const erpMapped: OfferBanner[] = [];

  for (const camp of activeErp) {
    const code = camp.couponCode?.trim().toUpperCase();
    if (code && existingCodes.has(code)) continue;
    const isMember =
      camp.requiresAccount ||
      camp.type === 'Members-Only Offer' ||
      camp.type === 'Birthday Campaign' ||
      camp.type === 'Wedding Anniversary Campaign';
    const endDateIso = camp.endDate
      ? `${camp.endDate}${camp.endDate.includes('T') ? '' : 'T23:59:59Z'}`
      : '2027-12-31T23:59:59Z';
    if (!isNotExpired(endDateIso)) continue;
    const validBanner =
      camp.bannerImage &&
      (camp.bannerImage.startsWith('/assets/aistudio/') ||
        camp.bannerImage.startsWith('data:') ||
        camp.bannerImage.startsWith('http'))
        ? camp.bannerImage
        : camp.division === 'Skincare'
        ? STORE_IMAGES.serum
        : STORE_IMAGES.hero;
    erpMapped.push({
      id: `erp-offer-${camp.id}`,
      badge:
        camp.discountType === 'percentage' && camp.discountAmount > 0
          ? `${camp.discountAmount}% ছাড়`
          : camp.discountType === 'free_delivery'
          ? 'ফ্রি ডেলিভারি'
          : camp.discountAmount > 0
          ? `৳${camp.discountAmount} ছাড়`
          : camp.type,
      title: camp.name,
      subtitle: camp.description || camp.type,
      type: isMember ? 'member' : 'public',
      couponCode: code || undefined,
      minOrder: camp.minOrderValue || undefined,
      filterDepartment:
        camp.division === 'Skincare' ? 'skincare' : camp.division === 'Dress' ? 'dress' : undefined,
      expiresAt: endDateIso,
      bannerImage: validBanner,
    });
  }

  return [...erpMapped, ...base];
}

export function buildMergedLooks(
  erpShopLook: ShopLookConfig | undefined,
  catalog: AlvinaProduct[]
): LookBundle[] {
  const activeCustom = (erpShopLook?.items || []).filter((l) => l.status === 'Active');
  if (activeCustom.length === 0) return INITIAL_LOOKS;

  const customMapped: LookBundle[] = activeCustom
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map((look) => {
      const lookItems: LookItem[] = (look.products || []).map((pin, idx) => {
        const matched = catalog.find((p) => p.erpId === pin.productId) || catalog[idx % Math.max(1, catalog.length)];
        return {
          id: `${look.id}-item-${idx}`,
          productId: matched?.id || 'prod-lemon-angrakha',
          brand: matched?.brand || 'ALVINA Atelier',
          title: matched?.name || pin.roleLabel,
          price: matched?.price || Math.round((look.bundlePrice || 2500) / Math.max(1, look.products.length)),
          originalPrice: matched?.originalPrice,
          kind: pin.roleLabel,
          crop: 'center center',
          sizes:
            look.sizeOptions && look.sizeOptions.length > 0
              ? look.sizeOptions
              : matched?.sizes || ['Free Size'],
          image: matched?.images[0] || STORE_IMAGES.taupeCoord,
        };
      });
      const imageUrl =
        look.modelImage &&
        (look.modelImage.startsWith('/assets/aistudio/') ||
          look.modelImage.startsWith('data:') ||
          look.modelImage.startsWith('http'))
          ? look.modelImage
          : lookItems[0]?.image || STORE_IMAGES.taupeCoord;
      return {
        id: look.id,
        name: look.title,
        subtitle: look.description || 'Curated ALVINA Look',
        image: imageUrl,
        allowIndividualPurchase: look.allowIndividualPurchase,
        bundleDiscountPercent: look.discountPercent || 10,
        items: lookItems,
      };
    });

  const seenIds = new Set(customMapped.map((c) => c.id));
  return [...customMapped, ...INITIAL_LOOKS.filter((l) => !seenIds.has(l.id))];
}

/**
 * Strictly validates an 11-digit Bangladesh mobile number (01XXXXXXXXX).
 * Strips formatting characters and optional leading +88/88 country code when followed by 01,
 * then enforces exact 11-digit length matching /^01[3-9]\d{8}$/.
 */
export function validateBdPhone11(raw: string): {
  valid: boolean;
  normalized: string;
  digitCount: number;
} {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    digits = digits.slice(2);
  }
  return {
    valid: /^01[3-9]\d{8}$/.test(digits),
    normalized: digits,
    digitCount: digits.length,
  };
}
