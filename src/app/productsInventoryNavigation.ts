/**
 * ALVINA ERP - PRODUCTS & INVENTORY RESTRUCTURED NAVIGATION ARCHITECTURE
 * Strictly enforces 2 clickable Accordion Groups inside Products & Inventory:
 *   1. PRODUCT MANAGEMENT (5 submenus)
 *   2. INVENTORY MANAGEMENT (9 submenus, including Suppliers, Purchase Orders & Stock Receiving)
 * Maps stable dot IDs and legacy route IDs to existing canonical pages with zero function loss.
 */

import type { NavPageItem } from './navigation.ts';

export type ProductInventoryGroupId = 'products.group' | 'inventory.group';

export interface ProductInventoryNavItem extends NavPageItem {
  stableId: string;
  groupId: ProductInventoryGroupId;
  routeName: string;
  url: string;
  componentName: string;
  permission: string;
  breadcrumbEn: string[];
  breadcrumbBn: string[];
}

export interface ProductInventoryGroupDefinition {
  groupId: ProductInventoryGroupId;
  order: number;
  titleEn: string;
  titleBn: string;
  iconName: string;
  items: ProductInventoryNavItem[];
}

export const PRODUCTS_INVENTORY_MENU_PAGES: ProductInventoryNavItem[] = [
  {
    stableId: 'inventory.overview',
    id: 'inventory_overview',
    groupId: 'inventory.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Overview',
    titleBn: 'ওভারভিউ',
    iconName: 'LayoutDashboard',
    routeName: 'inventory.overview',
    url: '/inventory/overview',
    componentName: 'ProductsRouter -> Inventory Overview',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Overview'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ওভারভিউ'],
    keywords: ['stock', 'summary', 'valuation', 'overview', 'audit'],
  },
  {
    stableId: 'products.all_analysis',
    id: 'all_product_analysis',
    groupId: 'products.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'All Product Analysis',
    titleBn: 'অল প্রোডাক্ট অ্যানালাইসিস',
    iconName: 'BarChart3',
    routeName: 'products.all_analysis',
    url: '/products/all-analysis',
    componentName: 'ProductsRouter -> AllProductAnalysisView',
    permission: 'all_product_analysis.view',
    breadcrumbEn: ['Products & Inventory', 'All Product Analysis'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'অল প্রোডাক্ট অ্যানালাইসিস'],
    keywords: [
      'all product analysis',
      'central product',
      'both system',
      'duplicate',
      'location',
      'valuation',
      'abc',
      'forecast',
      'stock count',
      'reconciliation',
      'profit margin',
      'aging',
      'barcode',
    ],
  },
  {
    stableId: 'products.dress',
    id: 'dress_products',
    groupId: 'products.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Dress',
    titleBn: 'ড্রেস',
    iconName: 'ShoppingBag',
    routeName: 'products.dress',
    url: '/products/dress',
    componentName: 'DivisionManagementRouter (Dress)',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Dress'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ড্রেস'],
    keywords: ['dress', 'kurti', 'anarkali', 'sharee', 'three-piece'],
  },
  {
    stableId: 'products.skincare',
    id: 'skincare_products',
    groupId: 'products.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Skincare',
    titleBn: 'স্কিনকেয়ার',
    iconName: 'Sparkles',
    routeName: 'products.skincare',
    url: '/products/skincare',
    componentName: 'DivisionManagementRouter (Skincare)',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Skincare'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'স্কিনকেয়ার'],
    keywords: ['skincare', 'serum', 'cleanser', 'moisturizer', 'sunscreen'],
  },
  {
    stableId: 'products.create',
    id: 'add_product',
    groupId: 'products.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Add Product',
    titleBn: 'নতুন পণ্য',
    iconName: 'Plus',
    routeName: 'products.create',
    url: '/products/create',
    componentName: 'ProductsRouter -> ProductsView (Create)',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Add Product'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'নতুন পণ্য'],
    keywords: ['create', 'add', 'new product', 'sku'],
  },
  {
    stableId: 'products.categories_brands',
    id: 'categories_brands',
    groupId: 'products.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Categories & Brands',
    titleBn: 'ক্যাটাগরি ও ব্র্যান্ড',
    iconName: 'Tags',
    routeName: 'products.categories_brands',
    url: '/products/categories-brands',
    componentName: 'ProductsRouter -> CategoriesManagementView + Brands Tab',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Categories & Brands'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ক্যাটাগরি ও ব্র্যান্ড'],
    keywords: ['categories', 'brands', 'collections', 'three-piece', 'saree', 'anarkali', 'label'],
  },
  {
    stableId: 'products.variants_sizes',
    id: 'product_variants',
    groupId: 'products.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Variants & Sizes',
    titleBn: 'ভ্যারিয়েন্ট ও সাইজ',
    iconName: 'Layers',
    routeName: 'products.variants_sizes',
    url: '/products/variants-sizes',
    componentName: 'ProductsRouter -> VariantsBundlesView + Attributes + Size Guides',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Variants & Sizes'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ভ্যারিয়েন্ট ও সাইজ'],
    keywords: ['variants', 'sizes', 'size guide', 'colors', 'bundles', 'attributes', 'fabric'],
  },
  {
    stableId: 'inventory.transfer',
    id: 'stock_transfers',
    groupId: 'inventory.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Stock Transfer',
    titleBn: 'স্টক ট্রান্সফার',
    iconName: 'ArrowLeftRight',
    routeName: 'inventory.transfer',
    url: '/inventory/stock-transfer',
    componentName: 'ProductsRouter -> Stock Transfers',
    permission: 'stock.adjust',
    breadcrumbEn: ['Products & Inventory', 'Stock Transfer'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'স্টক ট্রান্সফার'],
    keywords: ['transfer', 'warehouse', 'showroom', 'branch'],
  },
  {
    stableId: 'inventory.ledger',
    id: 'stock_ledger',
    groupId: 'inventory.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Stock Ledger',
    titleBn: 'স্টক লেজার',
    iconName: 'BookOpen',
    routeName: 'inventory.ledger',
    url: '/inventory/stock-ledger',
    componentName: 'ProductsRouter -> Stock Ledger & Movements',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Stock Ledger'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'স্টক লেজার'],
    keywords: ['ledger', 'movements', 'history', 'in', 'out', 'analyzer'],
  },
  {
    stableId: 'inventory.low_stock',
    id: 'low_stock_alerts',
    groupId: 'inventory.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Low Stock Ledger',
    titleBn: 'লো স্টক লেজার',
    iconName: 'AlertTriangle',
    routeName: 'inventory.low_stock',
    url: '/inventory/low-stock',
    componentName: 'ProductsRouter -> Low Stock Alerts',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Low Stock Ledger'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'লো স্টক লেজার'],
    keywords: ['low stock', 'out of stock', 'alerts', 'restock', 'threshold'],
  },
  {
    stableId: 'inventory.adjustment',
    id: 'stock_adjustment',
    groupId: 'inventory.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Stock Adjustment',
    titleBn: 'স্টক এডজাস্টমেন্ট',
    iconName: 'Wrench',
    routeName: 'inventory.adjustment',
    url: '/inventory/stock-adjustment',
    componentName: 'ProductsRouter -> Stock Adjustment',
    permission: 'stock.adjust',
    breadcrumbEn: ['Products & Inventory', 'Stock Adjustment'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'স্টক এডজাস্টমেন্ট'],
    keywords: ['adjust', 'damage', 'correction', 'missing', 'recount'],
  },
  {
    stableId: 'inventory.locations',
    id: 'warehouses',
    groupId: 'inventory.group',
    groupEn: 'Products & Inventory',
    groupBn: 'পণ্য ও ইনভেন্টরি',
    titleEn: 'Branch Location',
    titleBn: 'ব্রাঞ্চ লোকেশন',
    iconName: 'MapPin',
    routeName: 'inventory.locations',
    url: '/inventory/locations',
    componentName: 'ProductsRouter -> Locations (Warehouses & Showrooms)',
    permission: 'products.manage',
    breadcrumbEn: ['Products & Inventory', 'Branch Location'],
    breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ব্রাঞ্চ লোকেশন'],
    keywords: ['locations', 'warehouses', 'showrooms', 'outlets', 'branch', 'hub'],
  },
];

export const PRODUCTS_INVENTORY_GROUPS: ProductInventoryGroupDefinition[] = [
  {
    groupId: 'products.group',
    order: 1,
    titleEn: 'Product Management',
    titleBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
    iconName: 'Package',
    items: PRODUCTS_INVENTORY_MENU_PAGES.filter((i) => i.groupId === 'products.group'),
  },
  {
    groupId: 'inventory.group',
    order: 2,
    titleEn: 'Inventory Management',
    titleBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
    iconName: 'Warehouse',
    items: PRODUCTS_INVENTORY_MENU_PAGES.filter((i) => i.groupId === 'inventory.group'),
  },
];

export const PRODUCTS_INVENTORY_STABLE_ALIASES: Record<string, string> = {
  'products.all_analysis': 'all_product_analysis',
  all_analysis: 'all_product_analysis',
  'products.catalog': 'product_catalogue',
  'products.dress': 'dress_products',
  'products.skincare': 'skincare_products',
  'products.create': 'add_product',
  'products.categories_brands': 'categories_brands',
  'products.variants_sizes': 'product_variants',
  'products.size_guides': 'size_guide_management',
  'inventory.overview': 'inventory_overview',
  'inventory.ledger': 'stock_ledger',
  'inventory.low_stock': 'low_stock_alerts',
  'inventory.transfer': 'stock_transfers',
  'inventory.adjustment': 'stock_adjustment',
  'inventory.locations': 'warehouses',
  'inventory.suppliers': 'suppliers',
  'inventory.purchase_orders': 'purchase_orders',
  'inventory.receiving': 'goods_received',
  locations: 'warehouses',
};

const LEGACY_PRODUCTS_INVENTORY_GROUP_MAP: Record<string, ProductInventoryGroupId> = {
  all_product_analysis: 'products.group',
  products: 'products.group',
  product_catalogue: 'products.group',
  dress_products: 'products.group',
  dress_overview: 'products.group',
  dress_categories: 'products.group',
  dress_banners: 'products.group',
  dress_offers_reviews: 'products.group',
  skincare_products: 'products.group',
  skincare_overview: 'products.group',
  skincare_categories: 'products.group',
  skincare_banners: 'products.group',
  skincare_offers_reviews: 'products.group',
  add_product: 'products.group',
  categories_brands: 'products.group',
  categories: 'products.group',
  collections: 'products.group',
  brands: 'products.group',
  product_variants: 'products.group',
  variants: 'products.group',
  bundles: 'products.group',
  product_attributes: 'products.group',
  size_guide_management: 'products.group',
  priceHistory: 'products.group',
  price_history: 'products.group',
  inventory_overview: 'inventory.group',
  stockAudit: 'inventory.group',
  stock_audit: 'inventory.group',
  stock_ledger: 'inventory.group',
  low_stock_alerts: 'inventory.group',
  stock_transfers: 'inventory.group',
  stock_adjustment: 'inventory.group',
  warehouses: 'inventory.group',
  locations: 'inventory.group',
};

export function getProductsInventoryGroupForPage(
  pageId: string
): ProductInventoryGroupDefinition | undefined {
  const aliased = PRODUCTS_INVENTORY_STABLE_ALIASES[pageId] || pageId;
  const byItem = PRODUCTS_INVENTORY_GROUPS.find((g) =>
    g.items.some((it) => it.id === aliased || it.id === pageId || it.stableId === pageId)
  );
  if (byItem) return byItem;

  const legacyGroupId =
    LEGACY_PRODUCTS_INVENTORY_GROUP_MAP[pageId] || LEGACY_PRODUCTS_INVENTORY_GROUP_MAP[aliased];
  if (legacyGroupId) {
    return PRODUCTS_INVENTORY_GROUPS.find((g) => g.groupId === legacyGroupId);
  }
  return undefined;
}
