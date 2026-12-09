/**
 * ALVINA ERP - DRESS & SKINCARE DIVISION NAVIGATION
 * Dedicated extra main menus in Admin Dashboard for Dress and Skincare management.
 */

import type { NavPageItem } from './navigation.ts';

export const DRESS_MENU_PAGES: NavPageItem[] = [
  {
    id: 'dress_overview',
    titleEn: 'Overview',
    titleBn: 'ওভারভিউ',
    iconName: 'LayoutDashboard',
    keywords: ['dress', 'fashion', 'overview', 'kpi'],
  },
  {
    id: 'dress_products',
    titleEn: 'Dress Products',
    titleBn: 'ড্রেস পণ্য',
    iconName: 'ShoppingBag',
    keywords: ['dress', 'kurti', 'anarkali', 'sharee', 'catalog', 'products'],
  },
  {
    id: 'dress_categories',
    titleEn: 'Dress Categories',
    titleBn: 'ড্রেস ক্যাটাগরি',
    iconName: 'Layers',
    keywords: ['dress', 'categories', 'subcategories'],
  },
  {
    id: 'dress_banners',
    titleEn: 'Header & Banners',
    titleBn: 'হেডার ও ব্যানার',
    iconName: 'Images',
    keywords: ['dress', 'banner', 'hero', 'slider', 'header'],
  },
  {
    id: 'dress_offers_reviews',
    titleEn: 'Offers & Reviews',
    titleBn: 'অফার ও রিভিউ',
    iconName: 'Star',
    keywords: ['dress', 'offers', 'discounts', 'reviews'],
  },
];

export const SKINCARE_MENU_PAGES: NavPageItem[] = [
  {
    id: 'skincare_overview',
    titleEn: 'Overview',
    titleBn: 'ওভারভিউ',
    iconName: 'LayoutDashboard',
    keywords: ['skincare', 'beauty', 'overview', 'kpi'],
  },
  {
    id: 'skincare_products',
    titleEn: 'Skincare Products',
    titleBn: 'স্কিনকেয়ার পণ্য',
    iconName: 'Sparkles',
    keywords: ['skincare', 'serum', 'cleanser', 'moisturizer', 'sunscreen', 'catalog'],
  },
  {
    id: 'skincare_categories',
    titleEn: 'Skincare Categories',
    titleBn: 'স্কিনকেয়ার ক্যাটাগরি',
    iconName: 'Layers',
    keywords: ['skincare', 'categories', 'subcategories'],
  },
  {
    id: 'skincare_banners',
    titleEn: 'Header & Banners',
    titleBn: 'হেডার ও ব্যানার',
    iconName: 'Images',
    keywords: ['skincare', 'banner', 'hero', 'header'],
  },
  {
    id: 'skincare_offers_reviews',
    titleEn: 'Offers & Reviews',
    titleBn: 'অফার ও রিভিউ',
    iconName: 'Star',
    keywords: ['skincare', 'offers', 'discounts', 'reviews'],
  },
];

export const DRESS_PAGE_IDS = DRESS_MENU_PAGES.map((p) => p.id);
export const SKINCARE_PAGE_IDS = SKINCARE_MENU_PAGES.map((p) => p.id);

export const DRESS_SKINCARE_ROUTE_ALIASES: Record<string, string> = {
  dress: 'dress_overview',
  'dress.overview': 'dress_overview',
  'dress.products': 'dress_products',
  'dress.categories': 'dress_categories',
  'dress.banners': 'dress_banners',
  'dress.offers': 'dress_offers_reviews',
  skincare: 'skincare_overview',
  'skincare.overview': 'skincare_overview',
  'skincare.products': 'skincare_products',
  'skincare.categories': 'skincare_categories',
  'skincare.banners': 'skincare_banners',
  'skincare.offers': 'skincare_offers_reviews',
};
