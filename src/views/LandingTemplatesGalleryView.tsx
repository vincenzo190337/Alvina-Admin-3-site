import React, { useMemo, useState } from 'react';
import {
  Search,
  Eye,
  ArrowRight,
  CheckCircle2,
  Star,
  Copy,
  Heart,
  Monitor,
  Tablet,
  Smartphone,
  Plus,
  Palette,
} from 'lucide-react';
import { CustomLandingTemplate, Language, Product } from '../types';
import { sounds } from '../utils/soundEffects';
import type { BuilderBlock } from './LandingPageBuilderView';

export interface TemplateThemeOverride {
  bgColor: string;
  surfaceColor: string;
  accentColor: string;
  textColor: string;
}

const TEMPLATE_PALETTES: Record<string, TemplateThemeOverride & { wireframe: 'editorial' | 'grid' | 'spotlight' | 'funnel' | 'minimal' }> = {
  'alvina-premium-fashion': { bgColor: '#0B0F17', surfaceColor: '#0F2342', accentColor: '#2563EB', textColor: '#FFFFFF', wireframe: 'editorial' },
  'new-collection': { bgColor: '#18141E', surfaceColor: '#241F2D', accentColor: '#D4749C', textColor: '#FFFFFF', wireframe: 'grid' },
  'eid-special-collection': { bgColor: '#0F1F1C', surfaceColor: '#182E29', accentColor: '#D4AF37', textColor: '#FFFFFF', wireframe: 'funnel' },
  'ramadan-fashion': { bgColor: '#1A1625', surfaceColor: '#272236', accentColor: '#C99E67', textColor: '#FFFFFF', wireframe: 'spotlight' },
  'winter-collection': { bgColor: '#23171A', surfaceColor: '#312126', accentColor: '#E07A5F', textColor: '#FFFFFF', wireframe: 'grid' },
  'summer-collection': { bgColor: '#1F2421', surfaceColor: '#2B332E', accentColor: '#7FB685', textColor: '#FFFFFF', wireframe: 'grid' },
  'kurti-collection': { bgColor: '#261C24', surfaceColor: '#362733', accentColor: '#E5989B', textColor: '#FFFFFF', wireframe: 'grid' },
  'anarkali-collection': { bgColor: '#1B1126', surfaceColor: '#291B3A', accentColor: '#60A5FA', textColor: '#FFFFFF', wireframe: 'spotlight' },
  'angarkha-collection': { bgColor: '#2B1B17', surfaceColor: '#3B2620', accentColor: '#E09F3E', textColor: '#FFFFFF', wireframe: 'editorial' },
  'cotton-collection': { bgColor: '#1D2228', surfaceColor: '#2A313A', accentColor: '#7EBDC2', textColor: '#FFFFFF', wireframe: 'grid' },
  'new-arrivals': { bgColor: '#15192B', surfaceColor: '#202640', accentColor: '#2563EB', textColor: '#FFFFFF', wireframe: 'grid' },
  'best-sellers': { bgColor: '#231820', surfaceColor: '#32222E', accentColor: '#F4A261', textColor: '#FFFFFF', wireframe: 'funnel' },
  'single-product-sales': { bgColor: '#16111D', surfaceColor: '#231B2E', accentColor: '#FF6B9D', textColor: '#FFFFFF', wireframe: 'spotlight' },
  'flash-sale': { bgColor: '#2A1215', surfaceColor: '#3D1B20', accentColor: '#FF5A5F', textColor: '#FFFFFF', wireframe: 'funnel' },
  'clearance-sale': { bgColor: '#241914', surfaceColor: '#36261E', accentColor: '#F59E0B', textColor: '#FFFFFF', wireframe: 'funnel' },
  'premium-product-showcase': { bgColor: '#141418', surfaceColor: '#202027', accentColor: '#94A3B8', textColor: '#FFFFFF', wireframe: 'spotlight' },
  'fashion-brand-story': { bgColor: '#221C1B', surfaceColor: '#312826', accentColor: '#C59B76', textColor: '#FFFFFF', wireframe: 'editorial' },
  'newsletter-landing-page': { bgColor: '#0B0F17', surfaceColor: '#0F2342', accentColor: '#2563EB', textColor: '#FFFFFF', wireframe: 'minimal' },
  'campaign-lead-generation': { bgColor: '#152028', surfaceColor: '#1F303D', accentColor: '#38BDF8', textColor: '#FFFFFF', wireframe: 'funnel' },
  'custom-blank-layout': { bgColor: '#0B0F17', surfaceColor: '#0F2342', accentColor: '#2563EB', textColor: '#FFFFFF', wireframe: 'minimal' },
};

export function getTemplatePalette(id: string) {
  return (
    TEMPLATE_PALETTES[id] || {
      bgColor: '#0B0F17',
      surfaceColor: '#0F2342',
      accentColor: '#2563EB',
      textColor: '#FFFFFF',
      wireframe: 'grid' as const,
    }
  );
}

export interface LandingTemplate {
  id: string;
  name: string;
  category:
    | 'Premium Fashion'
    | 'New Collection'
    | 'Eid Collection'
    | 'Ramadan Campaign'
    | 'Winter Collection'
    | 'Summer Collection'
    | 'Kurti Collection'
    | 'Anarkali Collection'
    | 'Angarkha Collection'
    | 'Cotton Collection'
    | 'New Arrivals'
    | 'Best Sellers'
    | 'Single Product Sales'
    | 'Flash Sale'
    | 'Clearance Sale'
    | 'Product Showcase'
    | 'Brand Story'
    | 'Newsletter Subscription'
    | 'Lead Generation'
    | 'Custom Landing Page';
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
}

export const STARTER_TEMPLATES: LandingTemplate[] = [
  {
    id: 'alvina-premium-fashion',
    name: 'ALVINA Premium Fashion',
    category: 'Premium Fashion',
    layoutStructure: 'Signature Editorial Hero + Curated Product Showcase + Brand Guarantee + Express COD',
    description: 'Flagship ALVINA luxury fashion campaign template with live shared catalogue and COD checkout.',
    conversionRate: '5.3%',
    rating: 5.0,
    lastUpdated: '13 Nov 2026',
    tier: 'Premium',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    badges: ['Signature', 'High CVR'],
    blockTypes: ['Announcement Bar', 'Hero Banner', 'Live Product Grid', 'Trust Badges', 'Quick COD Form'],
  },
  {
    id: 'new-collection',
    name: 'New Collection',
    category: 'New Collection',
    layoutStructure: 'Lookbook Hero + Category Highlights + 4-Col New Collection Grid + Quick Order',
    description: 'Launch any new seasonal fashion capsule with dynamic catalogue sync and fast delivery badges.',
    conversionRate: '4.6%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Co-ord Set',
    previewImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    badges: ['Fresh Launch', 'Shared DB'],
    blockTypes: ['Hero Banner', 'Category Grid', 'Live Product Grid', 'Reviews Carousel', 'Quick COD Form'],
  },
  {
    id: 'eid-special-collection',
    name: 'Eid Special Collection',
    category: 'Eid Collection',
    layoutStructure: 'Festive Fullscreen Hero + Eid Countdown Timer + Three-Piece & Anarkali Grid + Quick COD',
    description: 'Luxury Eid collection funnel with urgency timer, size 36–56 chart, and one-page COD checkout.',
    conversionRate: '5.6%',
    rating: 5.0,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    badges: ['Eid Special', 'COD Ready'],
    blockTypes: ['Announcement Bar', 'Hero Banner', 'Countdown Timer', 'Live Product Grid', 'Size Guide 36-56', 'Quick COD Form'],
  },
  {
    id: 'ramadan-fashion',
    name: 'Ramadan Fashion',
    category: 'Ramadan Campaign',
    layoutStructure: 'Serene Modest Hero + Abaya & Kaftan Spotlight + Fabric Guide + Reviews + COD Form',
    description: 'Modest fashion, Dubai abaya, and embroidered Ramadan wear arranged in an editorial layout.',
    conversionRate: '4.7%',
    rating: 4.9,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Abaya',
    previewImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    badges: ['Ramadan Edit', 'Modest Wear'],
    blockTypes: ['Hero Banner', 'Single Product Spotlight', 'Fabric & Care', 'Customer Reviews', 'Quick COD Form'],
  },
  {
    id: 'winter-collection',
    name: 'Winter Collection',
    category: 'Winter Collection',
    layoutStructure: 'Warm Velvet Hero + 3-Col Feature Strip + Velvet & Shawl Product Grid + COD Form',
    description: 'Winter velvet suites, embroidered shawls, and warm festive layering pieces.',
    conversionRate: '4.5%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Shawl',
    previewImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    badges: ['Winter Edit', 'Velvet & Shawl'],
    blockTypes: ['Hero Banner', 'Three-Column Features', 'Live Product Grid', 'Delivery Info', 'Quick COD Form'],
  },
  {
    id: 'summer-collection',
    name: 'Summer Collection',
    category: 'Summer Collection',
    layoutStructure: 'Airy Pastel Hero + Breathable Lawn Grid + Size Chart + Instant Add-to-Cart',
    description: 'Lightweight summer lawn, pastel shades, and airy daily kurtis built for warm weather.',
    conversionRate: '4.9%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Kurti',
    previewImage: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    badges: ['Summer Ready', 'Breathable'],
    blockTypes: ['Hero Banner', 'Live Product Grid', 'Fabric & Care', 'Trust Badges', 'Quick COD Form'],
  },
  {
    id: 'kurti-collection',
    name: 'Kurti Collection',
    category: 'Kurti Collection',
    layoutStructure: 'Everyday Chic Hero + Kurti Showcase Grid + Size Selector 36-56 + Fast COD',
    description: 'Dedicated kurti and tunic showcase connected directly to ALVINA Kurti stock and variants.',
    conversionRate: '5.2%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Kurti',
    previewImage: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    badges: ['Kurti Edit', 'Fast Order'],
    blockTypes: ['Hero Banner', 'Live Product Grid', 'Size Guide 36-56', 'Quick COD Form'],
  },
  {
    id: 'anarkali-collection',
    name: 'Anarkali Collection',
    category: 'Anarkali Collection',
    layoutStructure: 'Royal Flared Hero + Single Anarkali Spotlight + Lookbook Gallery + COD Checkout',
    description: 'Floor-length flared anarkali and festive partywear funnel with zoomable lookbook gallery.',
    conversionRate: '4.8%',
    rating: 4.9,
    lastUpdated: '13 Nov 2026',
    tier: 'Premium',
    featuredProductCategory: 'Anarkali',
    previewImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    badges: ['Anarkali', 'Partywear'],
    blockTypes: ['Hero Banner', 'Single Product Spotlight', 'Lookbook Gallery', 'Reviews Carousel', 'Quick COD Form'],
  },
  {
    id: 'angarkha-collection',
    name: 'Angarkha Collection',
    category: 'Angarkha Collection',
    layoutStructure: 'Artisan Heritage Hero + Angarkha Silhouette Story + Product Grid + Size Chart + COD',
    description: 'Traditional wrap-tie angarkha dresses with tassel detailing and contemporary elegance.',
    conversionRate: '4.4%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Premium',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    badges: ['Angarkha', 'Artisan Craft'],
    blockTypes: ['Hero Banner', 'Two-Column Story', 'Live Product Grid', 'Size Guide 36-56', 'Quick COD Form'],
  },
  {
    id: 'cotton-collection',
    name: 'Cotton Collection',
    category: 'Cotton Collection',
    layoutStructure: 'Pure Comfort Hero + Fabric Breakdown + 100% Cotton Catalogue Grid + COD Checkout',
    description: 'Daily wear pure cotton, Swiss voile, and handloom embroidered comfort outfits.',
    conversionRate: '5.0%',
    rating: 4.7,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Kurti',
    previewImage: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    badges: ['100% Cotton', 'Daily Wear'],
    blockTypes: ['Hero Banner', 'Fabric & Care', 'Live Product Grid', 'Return Policy', 'Quick COD Form'],
  },
  {
    id: 'new-arrivals',
    name: 'New Arrivals',
    category: 'New Arrivals',
    layoutStructure: 'Just-Dropped Ticker + Lookbook Carousel + New Arrival Feed + WhatsApp Concierge',
    description: 'Automatically displays the newest active arrivals synced from the shared ALVINA catalogue.',
    conversionRate: '4.3%',
    rating: 4.7,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Co-ord Set',
    previewImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    badges: ['Auto-Synced', 'New Drop'],
    blockTypes: ['Announcement Bar', 'Hero Banner', 'Product Carousel', 'WhatsApp Contact', 'Quick COD Form'],
  },
  {
    id: 'best-sellers',
    name: 'Best Sellers',
    category: 'Best Sellers',
    layoutStructure: 'Top-Rated Proof Hero + Best Sellers Live Grid + Verified Customer Reviews + COD Form',
    description: 'Highlights highest-converting customer favorites paired with verified reviews.',
    conversionRate: '5.7%',
    rating: 4.9,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    badges: ['Top Rated', 'Best Sellers'],
    blockTypes: ['Announcement Bar', 'Live Product Grid', 'Reviews Carousel', 'Trust Badges', 'Quick COD Form'],
  },
  {
    id: 'single-product-sales',
    name: 'Single Product Sales',
    category: 'Single Product Sales',
    layoutStructure: 'Direct SKU Spotlight + Size 36-56 & Color Picker + Fabric Care + Embedded COD Form',
    description: 'Laser-focused single-product ad funnel engineered for paid Meta & TikTok traffic.',
    conversionRate: '6.2%',
    rating: 5.0,
    lastUpdated: '13 Nov 2026',
    tier: 'Premium',
    featuredProductCategory: 'Anarkali',
    previewImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    badges: ['Ad Funnel', 'Direct COD'],
    blockTypes: ['Scarcity Bar', 'Single Product Spotlight', 'Size Guide 36-56', 'Trust Badges', 'Quick COD Form'],
  },
  {
    id: 'flash-sale',
    name: 'Flash Sale',
    category: 'Flash Sale',
    layoutStructure: 'Urgency Alert Bar + Live Countdown Clock + Flash Discount Grid + Express Checkout',
    description: '24-hour flash promotion with live countdown clock and limited stock alerts.',
    conversionRate: '5.5%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    badges: ['24h Timer', 'Urgency'],
    blockTypes: ['Scarcity Bar', 'Countdown Timer', 'Coupon Display', 'Live Product Grid', 'Quick COD Form'],
  },
  {
    id: 'clearance-sale',
    name: 'Clearance Sale',
    category: 'Clearance Sale',
    layoutStructure: 'Last-Units Ticker + Promo Coupon Strip + Clearance Discount Grid + Sticky Buy Bar',
    description: 'End-of-season inventory clearance funnel with discount callouts and promo codes.',
    conversionRate: '5.8%',
    rating: 4.9,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Kurti',
    previewImage: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    badges: ['Clearance', 'Discount Grid'],
    blockTypes: ['Announcement Bar', 'Scarcity Bar', 'Coupon Display', 'Live Product Grid', 'Quick COD Form'],
  },
  {
    id: 'premium-product-showcase',
    name: 'Premium Product Showcase',
    category: 'Product Showcase',
    layoutStructure: 'Cinematic Editorial Hero + Split Detail Breakdown + Lookbook Gallery + VIP Order Form',
    description: 'High-ticket luxury garment presentation showcasing embroidery craft and silk details.',
    conversionRate: '4.5%',
    rating: 4.9,
    lastUpdated: '13 Nov 2026',
    tier: 'Premium',
    featuredProductCategory: 'Anarkali',
    previewImage: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    badges: ['Luxury', 'Editorial'],
    blockTypes: ['Hero Banner', 'Two-Column Showcase', 'Lookbook Gallery', 'Single Product Spotlight', 'Quick COD Form'],
  },
  {
    id: 'fashion-brand-story',
    name: 'Fashion Brand Story',
    category: 'Brand Story',
    layoutStructure: 'Founder & Craft Story Hero + 3-Pillar Values + Artisan Gallery + Curated Shop Grid',
    description: 'Story-first campaign introducing ALVINA craftsmanship ("Beauty in Every Little Thing").',
    conversionRate: '4.1%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    badges: ['Brand Story', 'Craftsmanship'],
    blockTypes: ['Hero Banner', 'Two-Column Story', 'Three-Column Values', 'Lookbook Gallery', 'Live Product Grid'],
  },
  {
    id: 'newsletter-landing-page',
    name: 'Newsletter Landing Page',
    category: 'Newsletter Subscription',
    layoutStructure: 'Editorial Invitation Hero + Private Sale Coupon + Email/WhatsApp Opt-in + Lookbook',
    description: 'Grow ALVINA VIP subscriber base with lookbook previews and subscriber-only coupons.',
    conversionRate: '6.0%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Co-ord Set',
    previewImage: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    badges: ['Subscriber Opt-in', 'VIP Club'],
    blockTypes: ['Hero Banner', 'Coupon Display', 'Newsletter Form', 'Lookbook Gallery', 'Trust Badges'],
  },
  {
    id: 'campaign-lead-generation',
    name: 'Campaign Lead Generation',
    category: 'Lead Generation',
    layoutStructure: 'Pre-Launch Offer Hero + VIP Lead Form + Coupon Incentive + WhatsApp Direct Connect',
    description: 'Capture high-intent leads before festive drops and sync directly into ALVINA Leads CRM.',
    conversionRate: '6.4%',
    rating: 4.9,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'Three Piece',
    previewImage: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    badges: ['Lead Capture', 'CRM Synced'],
    blockTypes: ['Announcement Bar', 'Hero Banner', 'Lead Capture Form', 'Coupon Display', 'WhatsApp Contact'],
  },
  {
    id: 'custom-blank-layout',
    name: 'Custom Blank Layout',
    category: 'Custom Landing Page',
    layoutStructure: 'Clean Starter Canvas (Heading + Live Product Grid + COD Checkout) Ready to Customize',
    description: 'Minimalist starting layout allowing full drag-and-drop customization from scratch.',
    conversionRate: '4.4%',
    rating: 4.8,
    lastUpdated: '13 Nov 2026',
    tier: 'Free',
    featuredProductCategory: 'All',
    previewImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    badges: ['Flexible Canvas', 'Minimal'],
    blockTypes: ['Heading & Paragraph', 'Live Product Grid', 'Quick COD Form'],
  },
];

export function buildBlocksForTemplate(
  template: LandingTemplate,
  products: Product[],
  lang: Language = 'en',
  themeOverride?: Partial<TemplateThemeOverride>
): BuilderBlock[] {
  const isBn = lang === 'bn';
  const basePalette = getTemplatePalette(template.id);
  const bg = themeOverride?.bgColor || basePalette.bgColor;
  const surface = themeOverride?.surfaceColor || basePalette.surfaceColor;
  const accent = themeOverride?.accentColor || basePalette.accentColor;
  const text = themeOverride?.textColor || basePalette.textColor;

  const uid = () => `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const primaryProduct =
    products.find((p) =>
      template.featuredProductCategory === 'All'
        ? true
        : p.category.toLowerCase().includes(template.featuredProductCategory.toLowerCase())
    ) || products[0];

  const blocks: BuilderBlock[] = [
    {
      id: uid(),
      type: 'announcement',
      title: 'Campaign Announcement Bar',
      content: {
        badge: template.badges[0]?.toUpperCase() || 'ALVINA',
        text: isBn
          ? `${template.name} — সারাদেশে ক্যাশ অন ডেলিভারি ও ৭ দিনের সহজ এক্সচেঞ্জ সুবিধা!`
          : `${template.name} — Cash on Delivery across Bangladesh with 7-Day Easy Size Exchange!`,
        linkUrl: '#landing-cod-form',
      },
      styles: { bgColor: accent, textColor: '#FFFFFF', paddingY: 10, fontSize: 12, fontWeight: '700', textAlign: 'center' },
    },
    {
      id: uid(),
      type: 'hero_banner',
      title: `${template.name} Hero`,
      content: {
        headline: template.name,
        subheadline: isBn
          ? `${template.description} — Beauty in Every Little Thing.`
          : template.description,
        buttonText: isBn ? 'কালেকশন দেখুন ও অর্ডার করুন' : 'Shop Collection Now',
        buttonLink: '#landing-cod-form',
        imageUrl: template.previewImage,
      },
      styles: { bgColor: bg, textColor: text, paddingY: 36, fontSize: 28, fontWeight: '800', textAlign: 'center' },
    },
  ];

  if (template.id === 'flash-sale' || template.id === 'eid-special-collection' || template.id === 'clearance-sale') {
    blocks.push({
      id: uid(),
      type: 'countdown',
      title: 'Campaign Countdown Timer',
      content: {
        hours: 18,
        minutes: 30,
        seconds: 45,
        label: isBn ? 'অফারের সময় বাকি' : 'Offer Ends In',
        urgencyText: isBn
          ? 'সীমিত স্টক — অফার শেষ হওয়ার আগেই অর্ডার কনফার্ম করুন'
          : 'Limited stock remaining — reserve your size before timer expires',
      },
      styles: { bgColor: '#1c1028', textColor: '#e6b4fa', paddingY: 16, textAlign: 'center' },
    });
  }

  if (template.id === 'single-product-sales' || template.id === 'ramadan-fashion' || template.id === 'anarkali-collection' || template.id === 'premium-product-showcase') {
    blocks.push({
      id: uid(),
      type: 'single_product_spotlight',
      title: 'Featured Product Spotlight',
      content: {
        productId: primaryProduct?.id || 1,
        sizes: primaryProduct?.selectedSizes?.length ? primaryProduct.selectedSizes : ['36', '38', '40', '42', '44', '46'],
        selectedSize: '38',
        colors: ['Pastel Pink', 'Rose Gold', 'Emerald'],
        selectedColor: 'Pastel Pink',
        buttonText: isBn ? 'সরাসরি অর্ডার করুন (Buy Now)' : 'Order This Piece Now',
      },
      styles: { bgColor: '#180f24', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
    });
  }

  if (template.id === 'fashion-brand-story' || template.id === 'angarkha-collection') {
    blocks.push({
      id: uid(),
      type: 'two_column_section',
      title: 'Editorial Craft Story',
      content: {
        leftTitle: isBn ? 'ALVINA-এর কারুশিল্প ও ঐতিহ্য' : 'The ALVINA Craftsmanship Story',
        leftBody: isBn
          ? 'প্রতিটি সেলাইয়ে যত্ন ও প্রিমিয়াম ফেব্রিকের সমন্বয়ে তৈরি — বাংলাদেশের নারীদের আভিজাত্য ও স্বাচ্ছন্দ্যের প্রতীক।'
          : 'Hand-selected fabrics, intricate embroidery, and tailored silhouettes crafted for effortless elegance.',
        rightImage: template.previewImage,
      },
      styles: { bgColor: '#180f24', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
    });
  }

  if (template.id === 'newsletter-landing-page' || template.id === 'campaign-lead-generation') {
    blocks.push({
      id: uid(),
      type: 'coupon_display',
      title: 'VIP Coupon Reward',
      content: {
        code: 'ALVINA10',
        description: isBn ? 'ভিআইপি মেম্বারদের জন্য স্পেশাল ১০% ডিসকাউন্ট কোড' : 'Unlock 10% VIP discount on your first campaign order',
      },
      styles: { bgColor: '#1f122f', textColor: '#e6b4fa', paddingY: 16, textAlign: 'center' },
    });
    blocks.push({
      id: uid(),
      type: template.id === 'newsletter-landing-page' ? 'newsletter_form' : 'lead_form',
      title: template.id === 'newsletter-landing-page' ? 'VIP Newsletter Sign-Up' : 'Campaign Lead Capture',
      content: {
        heading: isBn
          ? 'এক্সক্লুসিভ ড্রপ ও কুপন কোড পেতে আপনার তথ্য দিন'
          : 'Join ALVINA Inner Circle for Private Drop Access',
        buttonText: isBn ? 'কুপন ও আপডেট নিন' : 'Claim Access',
      },
      styles: { bgColor: '#190e26', textColor: '#ffffff', paddingY: 24, textAlign: 'center' },
    });
  }

  // Always connect live shared Product Grid (unless custom-blank-layout uses only 3 minimal blocks)
  blocks.push({
    id: uid(),
    type: 'product_grid',
    title: `${template.name} — Live Shared Products`,
    content: {
      heading: isBn ? `${template.name} লাইভ কালেকশন` : `${template.name} — Live Catalogue`,
      source:
        template.id === 'best-sellers'
          ? 'bestsellers'
          : template.id === 'new-arrivals'
          ? 'new_arrivals'
          : template.featuredProductCategory !== 'All'
          ? 'category'
          : 'all',
      selectedCategory: template.featuredProductCategory !== 'All' ? template.featuredProductCategory : 'All',
      selectedBrand: 'All',
      manualProductIds: [],
      limit: 4,
      sortBy: 'newest',
      showPrice: true,
      showDiscount: true,
      showRating: true,
      showAddToCart: true,
      showBuyNow: true,
    },
    styles: { bgColor: '#140c1d', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
  });

  if (template.id !== 'custom-blank-layout') {
    blocks.push({
      id: uid(),
      type: 'trust_badges',
      title: 'ALVINA Trust Guarantee',
      content: {
        badge1: isBn ? 'ক্যাশ অন ডেলিভারি (COD)' : 'Cash on Delivery',
        badge2: isBn ? '৭ দিনের সহজ এক্সচেঞ্জ' : '7-Day Exchange',
        badge3: isBn ? '১০০% অরিজিনাল ফেব্রিক' : '100% Authentic Fabric',
        badge4: isBn ? 'দেখে নিয়ে পেমেন্ট' : 'Check Before Payment',
      },
      styles: { bgColor: surface, textColor: '#34d399', paddingY: 16, textAlign: 'center' },
    });
  }

  blocks.push({
    id: uid(),
    type: 'quick_cod_form',
    title: 'Shared Ecommerce COD Checkout',
    content: {
      formTitle: isBn ? 'অর্ডার কনফার্ম করতে নিচের ফর্মটি পূরণ করুন' : 'Complete Your Express COD Order',
      formSubtitle: isBn
        ? 'কোনো অগ্রিম পেমেন্ট ছাড়াই অর্ডার করুন, ডেলিভারি ম্যানের সামনে দেখে পেমেন্ট করুন।'
        : 'Pay cash on delivery after checking your parcel — synced directly with ALVINA Order Management.',
      insideDhakaDelivery: 70,
      outsideDhakaDelivery: 130,
    },
    styles: { bgColor: bg, textColor: text, paddingY: 32, textAlign: 'center' },
  });

  return blocks.map((b) =>
    b.type === 'announcement'
      ? b
      : {
          ...b,
          styles: {
            ...b.styles,
            bgColor: b.type === 'product_grid' ? surface : b.styles.bgColor === '#160d21' ? bg : b.styles.bgColor,
            textColor: b.type === 'trust_badges' ? b.styles.textColor : text,
          },
        }
  );
}

interface LandingTemplatesGalleryViewProps {
  customTemplates?: CustomLandingTemplate[];
  onSaveTemplate?: (template: CustomLandingTemplate) => void | Promise<void>;
  onSelectTemplate: (template: LandingTemplate, themeOverride?: Partial<TemplateThemeOverride>) => void;
  onStartBlank?: () => void;
  lang?: Language;
}

export const LandingTemplatesGalleryView: React.FC<LandingTemplatesGalleryViewProps> = ({
  customTemplates = [],
  onSaveTemplate,
  onSelectTemplate,
  onStartBlank,
  lang = 'en',
}) => {
  const [localCopies, setLocalCopies] = useState<LandingTemplate[]>([]);
  const [favorites, setFavorites] = useState<string[]>(['alvina-premium-fashion', 'eid-special-collection']);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [cardPreviewMode, setCardPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewModalTemplate, setPreviewModalTemplate] = useState<LandingTemplate | null>(null);
  const [modalViewport, setModalViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [customTheme, setCustomTheme] = useState<Partial<TemplateThemeOverride>>({});
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState<LandingTemplate['category']>('Custom Landing Page');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [newTplTier, setNewTplTier] = useState<'Free' | 'Premium'>('Free');
  const [newTplPreviewImage, setNewTplPreviewImage] = useState('/src/assets/images/fashion_organza_dress_1791729125639.jpg');

  const isBn = lang === 'bn';

  const templates = useMemo<LandingTemplate[]>(() => {
    const map = new Map<string, LandingTemplate>();
    [...(customTemplates as unknown as LandingTemplate[]), ...localCopies, ...STARTER_TEMPLATES].forEach((tpl) => {
      if (tpl && tpl.id && !map.has(tpl.id)) {
        map.set(tpl.id, {
          ...tpl,
          badges: tpl.badges || ['Custom'],
          blockTypes: tpl.blockTypes || ['Hero Banner', 'Live Product Grid', 'Quick COD Form'],
        });
      }
    });
    return Array.from(map.values());
  }, [customTemplates, localCopies]);

  const categories = [
    'All',
    ...Array.from(new Set(templates.map((t) => t.category))),
  ];

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
    sounds.playBeep();
  };

  const handleDuplicateTemplate = (tpl: LandingTemplate) => {
    const copy: LandingTemplate = {
      ...tpl,
      id: `${tpl.id}-copy-${Date.now().toString().slice(-4)}`,
      name: `${tpl.name} (Copy)`,
      lastUpdated: new Date().toISOString().slice(0, 10),
    };
    setLocalCopies((prev) => [copy, ...prev]);
    onSaveTemplate?.({
      ...copy,
      isCustom: true,
      createdAt: new Date().toISOString(),
    });
    sounds.playCashRegister();
  };

  const handleCreateCustomTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplName.trim()) return;
    const customTpl: CustomLandingTemplate = {
      id: `custom-tpl-${Date.now().toString().slice(-5)}`,
      name: newTplName.trim(),
      category: newTplCategory,
      layoutStructure: 'Custom Hero Banner + Live Product Catalogue + Trust Strip + Express COD Form',
      description:
        newTplDesc.trim() ||
        'Persisted custom ALVINA campaign template connected with Shared Product & Order Database.',
      conversionRate: '5.1%',
      rating: 5.0,
      lastUpdated: new Date().toISOString().slice(0, 10),
      tier: newTplTier,
      featuredProductCategory: 'Three Piece',
      previewImage: newTplPreviewImage.trim() || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      badges: ['Custom Persisted', 'Responsive'],
      blockTypes: ['Announcement Bar', 'Hero Banner', 'Live Product Grid', 'Size Guide 36-56', 'Quick COD Form'],
      isCustom: true,
      createdAt: new Date().toISOString(),
    };
    setLocalCopies((prev) => [customTpl as unknown as LandingTemplate, ...prev]);
    onSaveTemplate?.(customTpl);
    setNewTplName('');
    setNewTplDesc('');
    setIsCreateOpen(false);
    sounds.playCashRegister();
  };

  const filteredTemplates = templates.filter((tpl) => {
    const matchesCategory = selectedCategory === 'All' || tpl.category === selectedCategory;
    const matchesFavorite = !onlyFavorites || favorites.includes(tpl.id);
    const matchesSearch =
      tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tpl.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesFavorite && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--admin-text)]">
            {isBn
              ? `ল্যান্ডিং পেজ টেমপ্লেট লাইব্রেরি (${templates.length}টি টেমপ্লেট)`
              : `Landing Page Template Library (${templates.length} Editable Templates)`}
          </h2>
          <p className="text-xs text-[var(--admin-text)] mt-1 max-w-2xl leading-relaxed">
            {isBn
              ? 'যত খুশি কাস্টম টেমপ্লেট তৈরি, ডুপ্লিকেট ও স্থায়ীভাবে সংরক্ষণ করুন — সম্পূর্ণ এডিটেবল ও ক্যাটালগ সিঙ্কড।'
              : 'Unlimited custom and starter templates — create, duplicate, persist to database, preview responsive sizes, and open in Visual Builder.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Desktop / Tablet / Mobile Card Preview Toggle */}
          <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            {([
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ] as const).map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => setCardPreviewMode(vp.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  cardPreviewMode === vp.id ? 'bg-[#2563EB] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <vp.icon className="w-3.5 h-3.5" />
                <span>{vp.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsPaletteOpen((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap border ${
              isPaletteOpen
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border-[var(--admin-border)]'
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>{isBn ? 'কালার ও ডিজাইন কাস্টমাইজ' : 'Customize Color & Design'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen((v) => !v)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'কাস্টম টেমপ্লেট সেভ' : 'Save Custom Template'}</span>
          </button>

          {onStartBlank && (
            <button
              type="button"
              onClick={onStartBlank}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'ব্ল্যাংক পেজ' : 'Start Blank'}</span>
            </button>
          )}
        </div>
      </div>

      {isPaletteOpen && (
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[#2563EB]/40 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold text-[var(--admin-text)]">
              {isBn ? 'গ্লোবাল টেমপ্লেট কালার ওভাররাইড:' : 'Template Color Override:'}
            </span>
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--admin-text-muted)]">Accent</span>
              <input
                type="color"
                value={customTheme.accentColor || '#2563EB'}
                onChange={(e) => setCustomTheme((p) => ({ ...p, accentColor: e.target.value }))}
                className="w-7 h-7 rounded border border-[var(--admin-border)] bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--admin-text-muted)]">Background</span>
              <input
                type="color"
                value={customTheme.bgColor || '#0B0F17'}
                onChange={(e) => setCustomTheme((p) => ({ ...p, bgColor: e.target.value, surfaceColor: e.target.value }))}
                className="w-7 h-7 rounded border border-[var(--admin-border)] bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[var(--admin-text-muted)]">Text</span>
              <input
                type="color"
                value={customTheme.textColor || '#FFFFFF'}
                onChange={(e) => setCustomTheme((p) => ({ ...p, textColor: e.target.value }))}
                className="w-7 h-7 rounded border border-[var(--admin-border)] bg-transparent cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-2">
            {[
              { name: 'Navy Matte', accentColor: '#2563EB', bgColor: '#0B0F17', surfaceColor: '#0F2342', textColor: '#FFFFFF' },
              { name: 'Rose Silk', accentColor: '#D4749C', bgColor: '#2A1822', surfaceColor: '#38222F', textColor: '#FFFFFF' },
              { name: 'Eid Emerald', accentColor: '#D4AF37', bgColor: '#0F1F1C', surfaceColor: '#182E29', textColor: '#FFFFFF' },
              { name: 'Pearl White', accentColor: '#2563EB', bgColor: '#FFFFFF', surfaceColor: '#F1F5F9', textColor: '#0F2342' },
            ].map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => setCustomTheme(preset)}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.accentColor }} />
                <span>{preset.name}</span>
              </button>
            ))}
            {Object.keys(customTheme).length > 0 && (
              <button
                type="button"
                onClick={() => setCustomTheme({})}
                className="px-2.5 py-1 rounded-lg text-rose-400 hover:underline cursor-pointer font-semibold"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {isCreateOpen && (
        <form onSubmit={handleCreateCustomTemplate} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[#2563EB]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'টেমপ্লেটের নাম *' : 'Template Name *'}</label>
            <input
              required
              value={newTplName}
              onChange={(e) => setNewTplName(e.target.value)}
              placeholder={isBn ? 'যেমন: Boishakh Exclusive 2026' : 'e.g. Boishakh Exclusive 2026'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ক্যাটাগরি' : 'Category'}</label>
            <select
              value={newTplCategory}
              onChange={(e) => setNewTplCategory(e.target.value as LandingTemplate['category'])}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Custom Landing Page">Custom Landing Page</option>
              <option value="Premium Fashion">Premium Fashion</option>
              <option value="Eid Collection">Eid Collection</option>
              <option value="Single Product Sales">Single Product Sales</option>
              <option value="Flash Sale">Flash Sale</option>
              <option value="New Collection">New Collection</option>
            </select>
          </div>
          <div>
            <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'টিয়ার' : 'Tier'}</label>
            <select
              value={newTplTier}
              onChange={(e) => setNewTplTier(e.target.value as 'Free' | 'Premium')}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Free">Free</option>
              <option value="Premium">Premium</option>
            </select>
          </div>
          <div>
            <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'প্রিভিউ ইমেজ URL' : 'Preview Image URL'}</label>
            <input
              value={newTplPreviewImage}
              onChange={(e) => setNewTplPreviewImage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <input
              value={newTplDesc}
              onChange={(e) => setNewTplDesc(e.target.value)}
              placeholder={isBn ? 'সংক্ষিপ্ত বর্ণনা (ঐচ্ছিক)...' : 'Short template description (optional)...'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'বাতিল' : 'Cancel'}
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">
              {isBn ? 'সেভ টেমপ্লেট' : 'Save Template'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 custom-scrollbar">
          <button
            type="button"
            onClick={() => setOnlyFavorites(!onlyFavorites)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
              onlyFavorites
                ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-rose-400 text-rose-400' : ''}`} />
            <span>Favorites ({favorites.length})</span>
          </button>

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'টেমপ্লেট বা ক্যাটাগরি খুঁজুন...' : 'Search templates...'}
            className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-4 py-2 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredTemplates.map((template) => {
          const isFav = favorites.includes(template.id);
          const pal = getTemplatePalette(template.id);
          const effectiveBg = customTheme.bgColor || pal.bgColor;
          const effectiveAccent = customTheme.accentColor || pal.accentColor;
          const effectiveSurface = customTheme.surfaceColor || pal.surfaceColor;

          return (
            <div
              key={template.id}
              className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB]/60 transition-colors flex flex-col justify-between group overflow-hidden"
            >
              {/* Thumbnail Preview + Palette & Structural Wireframe */}
              <div
                className="relative aspect-[16/10] overflow-hidden flex items-center justify-center p-2"
                style={{ backgroundColor: effectiveBg }}
              >
                <div
                  className={`relative h-full overflow-hidden rounded-lg border transition-all ${
                    cardPreviewMode === 'mobile'
                      ? 'w-24 mx-auto shadow-xl'
                      : cardPreviewMode === 'tablet'
                      ? 'w-44 mx-auto shadow-lg'
                      : 'w-full'
                  }`}
                  style={{ borderColor: effectiveAccent }}
                >
                  <img
                    src={template.previewImage}
                    alt={template.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  {/* Visual Layout Wireframe Strip */}
                  <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center gap-1">
                    <span className="h-1.5 rounded-full flex-1 opacity-90" style={{ backgroundColor: effectiveAccent }} />
                    <span className="h-1.5 w-6 rounded-full opacity-75" style={{ backgroundColor: effectiveSurface }} />
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase text-white" style={{ backgroundColor: effectiveAccent }}>
                      {pal.wireframe}
                    </span>
                  </div>
                </div>

                {/* Top Left Palette Swatch Dots */}
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-1.5 py-1 rounded-lg bg-black/50">
                  <span className="w-2.5 h-2.5 rounded-full border border-white/40" style={{ backgroundColor: effectiveBg }} title="Background" />
                  <span className="w-2.5 h-2.5 rounded-full border border-white/40" style={{ backgroundColor: effectiveSurface }} title="Surface" />
                  <span className="w-2.5 h-2.5 rounded-full border border-white/40" style={{ backgroundColor: effectiveAccent }} title="Accent" />
                </div>

                {/* Top Quick Actions Overlay */}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(template.id)}
                    className="p-1.5 rounded-lg bg-black/60 backdrop-blur-md text-white hover:bg-black/80 cursor-pointer"
                    title="Favorite"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-400 text-rose-400' : 'text-white'}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateTemplate(template)}
                    className="p-1.5 rounded-lg bg-black/60 backdrop-blur-md text-white hover:bg-black/80 cursor-pointer"
                    title="Duplicate Template"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Quick Preview Hover Overlay */}
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  <button
                    type="button"
                    onClick={() => {
                      setModalViewport(cardPreviewMode);
                      setPreviewModalTemplate(template);
                    }}
                    className="pointer-events-auto px-3 py-1.5 rounded-xl bg-white/20 text-white backdrop-blur-md hover:bg-white/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isBn ? 'প্রিভিউ' : 'Preview'}</span>
                  </button>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--admin-text-muted)] mb-1">
                    <span className="truncate">{template.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className={template.tier === 'Premium' ? 'text-amber-300 font-semibold' : 'text-emerald-400 font-semibold'}>
                      {template.tier}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--admin-text)] group-hover:text-[var(--admin-soft-text)] transition-colors leading-snug">
                      {template.name}
                    </h3>
                    <div className="flex items-center gap-0.5 text-amber-400 text-[11px] shrink-0 font-mono tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span>{template.rating}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[var(--admin-text-muted)] line-clamp-2 mt-1 leading-relaxed">
                    {template.description}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)] mt-2 font-mono tabular-nums">
                    <span className="text-emerald-400 font-semibold">{template.conversionRate} CVR</span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {template.lastUpdated}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2.5 border-t border-[var(--admin-border)] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModalViewport(cardPreviewMode);
                      setPreviewModalTemplate(template);
                    }}
                    className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] hover:text-[var(--admin-text)] transition-colors text-xs font-medium cursor-pointer"
                    title="Preview Template"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTemplate(template, Object.keys(customTheme).length > 0 ? customTheme : undefined)}
                    className="flex-1 px-3 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <span>{isBn ? 'ব্যবহার করুন' : 'Use Template'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Modal with Desktop / Tablet / Mobile View Switcher */}
      {previewModalTemplate && (
        <div
          className="fixed inset-0 z-50 alvina-modal-backdrop flex items-center justify-center p-4"
          onClick={() => setPreviewModalTemplate(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
              <div>
                <div className="text-[11px] text-[#2563EB] font-medium">
                  {previewModalTemplate.category} · {previewModalTemplate.tier} · Updated {previewModalTemplate.lastUpdated}
                </div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">{previewModalTemplate.name}</h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
                  {([
                    { id: 'desktop', icon: Monitor, label: 'Desktop' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet' },
                    { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                  ] as const).map((vp) => (
                    <button
                      key={vp.id}
                      type="button"
                      onClick={() => setModalViewport(vp.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer ${
                        modalViewport === vp.id ? 'bg-[#2563EB] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      <vp.icon className="w-3.5 h-3.5" />
                      <span>{vp.label}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewModalTemplate(null)}
                  className="p-1.5 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="flex justify-center bg-[var(--admin-surface-alt)] p-4 rounded-xl border border-[var(--admin-border)]">
              <div
                className={`relative rounded-xl overflow-hidden bg-black border border-[#1E293B] transition-all ${
                  modalViewport === 'mobile'
                    ? 'w-64 aspect-[9/14]'
                    : modalViewport === 'tablet'
                    ? 'w-96 aspect-[4/3]'
                    : 'w-full aspect-[16/9]'
                }`}
              >
                <img
                  src={previewModalTemplate.previewImage}
                  alt={previewModalTemplate.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-4">
                  <div className="text-xs font-bold text-[var(--admin-text)]">{previewModalTemplate.name}</div>
                  <div className="text-[11px] text-[var(--admin-soft-text)] mt-0.5">{previewModalTemplate.layoutStructure}</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[var(--admin-text)] block">
                {isBn ? 'এই টেমপ্লেটের অন্তর্ভূক্ত ব্লকসমূহ:' : 'Included Blocks & Sections:'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {previewModalTemplate.blockTypes.map((blk, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-soft-text)] flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                    <span className="truncate">{blk}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  handleDuplicateTemplate(previewModalTemplate);
                  setPreviewModalTemplate(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isBn ? 'ডুপ্লিকেট' : 'Duplicate'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewModalTemplate(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTemplate(previewModalTemplate, Object.keys(customTheme).length > 0 ? customTheme : undefined);
                    setPreviewModalTemplate(null);
                  }}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] flex items-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <span>{isBn ? 'বিল্ডারে ওপেন করুন' : 'Use Template'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
