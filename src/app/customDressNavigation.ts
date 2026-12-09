/**
 * ALVINA - CUSTOM DRESS PRODUCTION NAVIGATION CONFIG
 * Strict Flat 13-Page Structure inside Orders -> Custom Dress Production.
 * NO nested submenus, NO collapsible sidebar groups, NO menu groups.
 */

export type CustomDressPageId =
  | 'cdp_order_book'
  | 'cdp_design_catalog'
  | 'cdp_production'
  | 'cdp_karigors'
  | 'cdp_tailoring'
  | 'cdp_tailors'
  | 'cdp_quality_check'
  | 'cdp_ready_to_ship'
  | 'cdp_customer_lookup'
  | 'cdp_automatic_billing'
  | 'cdp_production_costs'
  | 'cdp_reports'
  | 'cdp_settings';

export type CustomDressIconKey =
  | 'book-open'
  | 'shirt'
  | 'factory'
  | 'users'
  | 'scissors'
  | 'user-round-cog'
  | 'clipboard-check'
  | 'package-check'
  | 'contact-round'
  | 'receipt'
  | 'calculator'
  | 'chart-no-axes-combined'
  | 'settings-2';

export interface CustomDressNavItem {
  id: CustomDressPageId;
  order: number;
  titleEn: string;
  titleBn: string;
  iconKey: CustomDressIconKey;
  lucideName: string;
}

/**
 * Exact 13 Flat Internal Pages in exact order from Specification §2.B.
 */
export const CUSTOM_DRESS_PAGES: CustomDressNavItem[] = [
  { id: 'cdp_order_book', order: 1, titleEn: 'Order Book', titleBn: 'অর্ডার বুক', iconKey: 'book-open', lucideName: 'BookOpen' },
  { id: 'cdp_design_catalog', order: 2, titleEn: 'Design Catalog', titleBn: 'ডিজাইন ক্যাটালগ', iconKey: 'shirt', lucideName: 'Shirt' },
  { id: 'cdp_production', order: 3, titleEn: 'Production', titleBn: 'প্রোডাকশন', iconKey: 'factory', lucideName: 'Factory' },
  { id: 'cdp_karigors', order: 4, titleEn: 'Karigor Management', titleBn: 'কারিগর ম্যানেজমেন্ট', iconKey: 'users', lucideName: 'Users' },
  { id: 'cdp_tailoring', order: 5, titleEn: 'Tailoring', titleBn: 'টেইলারিং', iconKey: 'scissors', lucideName: 'Scissors' },
  { id: 'cdp_tailors', order: 6, titleEn: 'Tailor Management', titleBn: 'টেইলার ম্যানেজমেন্ট', iconKey: 'user-round-cog', lucideName: 'UserRoundCog' },
  { id: 'cdp_quality_check', order: 7, titleEn: 'Quality Check', titleBn: 'কোয়ালিটি চেক', iconKey: 'clipboard-check', lucideName: 'ClipboardCheck' },
  { id: 'cdp_ready_to_ship', order: 8, titleEn: 'Ready to Ship', titleBn: 'রেডি টু শিপ', iconKey: 'package-check', lucideName: 'PackageCheck' },
  { id: 'cdp_customer_lookup', order: 9, titleEn: 'Customer Lookup', titleBn: 'কাস্টমার লুকআপ', iconKey: 'contact-round', lucideName: 'ContactRound' },
  { id: 'cdp_automatic_billing', order: 10, titleEn: 'Automatic Billing', titleBn: 'অটোমেটিক বিলিং', iconKey: 'receipt', lucideName: 'Receipt' },
  { id: 'cdp_production_costs', order: 11, titleEn: 'Production Costs', titleBn: 'প্রোডাকশন খরচ', iconKey: 'calculator', lucideName: 'Calculator' },
  { id: 'cdp_reports', order: 12, titleEn: 'Reports', titleBn: 'রিপোর্টস', iconKey: 'chart-no-axes-combined', lucideName: 'ChartNoAxesCombined' },
  { id: 'cdp_settings', order: 13, titleEn: 'Settings', titleBn: 'সেটিংস', iconKey: 'settings-2', lucideName: 'Settings2' },
];

export const CUSTOM_DRESS_PAGE_IDS = CUSTOM_DRESS_PAGES.map((p) => p.id);

export const CUSTOM_DRESS_ROUTE_ALIASES: Record<string, string> = {
  'custom-dress-production': 'custom_dress_production',
  'orders.custom_dress_production': 'custom_dress_production',
  'custom-dress': 'custom_dress_production',
  cdp_orders: 'cdp_order_book',
  cdp_designs: 'cdp_design_catalog',
  cdp_karigor_management: 'cdp_karigors',
  cdp_tailor_management: 'cdp_tailors',
  cdp_qc: 'cdp_quality_check',
  cdp_billing: 'cdp_automatic_billing',
  cdp_costs: 'cdp_production_costs',
};

export function isCustomDressRoute(pageId: string): boolean {
  return pageId === 'custom_dress_production' || CUSTOM_DRESS_PAGE_IDS.includes(pageId as CustomDressPageId);
}

export function resolveCustomDressInitialTab(pageId: string): CustomDressPageId {
  if (CUSTOM_DRESS_PAGE_IDS.includes(pageId as CustomDressPageId)) {
    return pageId as CustomDressPageId;
  }
  return 'cdp_order_book';
}
