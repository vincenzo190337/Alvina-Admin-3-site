/**
 * ALVINA ERP - PRODUCTS & INVENTORY RESTRUCTURED NAVIGATION ARCHITECTURE
 * Strictly enforces 2 clickable Accordion Groups inside Products & Inventory:
 *   1. PRODUCT MANAGEMENT (5 submenus)
 *   2. INVENTORY MANAGEMENT (9 submenus, including Suppliers, Purchase Orders & Stock Receiving)
 * Maps stable dot IDs and legacy route IDs to existing canonical pages with zero function loss.
 */

import { NavPageItem } from './navigation';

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

export const PRODUCTS_INVENTORY_GROUPS: ProductInventoryGroupDefinition[] = [
  {
    groupId: 'products.group',
    order: 1,
    titleEn: 'Product Management',
    titleBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
    iconName: 'Package',
    items: [
      {
        stableId: 'products.catalog',
        id: 'product_catalogue',
        groupId: 'products.group',
        groupEn: 'Product Management',
        groupBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
        titleEn: 'Product Catalog',
        titleBn: 'প্রোডাক্ট ক্যাটালগ',
        iconName: 'Package',
        routeName: 'products.catalog',
        url: '/products/catalog',
        componentName: 'ProductsRouter -> ProductsView (Catalog)',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Product Management', 'Product Catalog'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'প্রোডাক্ট ম্যানেজমেন্ট', 'প্রোডাক্ট ক্যাটালগ'],
        keywords: ['catalog', 'catalogue', 'items', 'price', 'sku', 'list'],
      },
      {
        stableId: 'products.create',
        id: 'add_product',
        groupId: 'products.group',
        groupEn: 'Product Management',
        groupBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
        titleEn: 'Add Product',
        titleBn: 'নতুন পণ্য',
        iconName: 'Plus',
        routeName: 'products.create',
        url: '/products/create',
        componentName: 'ProductsRouter -> ProductsView (Create)',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Product Management', 'Add Product'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'প্রোডাক্ট ম্যানেজমেন্ট', 'নতুন পণ্য'],
        keywords: ['create', 'add', 'new product', 'sku'],
      },
      {
        stableId: 'products.categories_brands',
        id: 'categories_brands',
        groupId: 'products.group',
        groupEn: 'Product Management',
        groupBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
        titleEn: 'Categories & Brands',
        titleBn: 'ক্যাটাগরি ও ব্র্যান্ড',
        iconName: 'Tags',
        routeName: 'products.categories_brands',
        url: '/products/categories-brands',
        componentName: 'ProductsRouter -> CategoriesManagementView + Brands Tab',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Product Management', 'Categories & Brands'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'প্রোডাক্ট ম্যানেজমেন্ট', 'ক্যাটাগরি ও ব্র্যান্ড'],
        keywords: ['categories', 'brands', 'collections', 'three-piece', 'saree', 'anarkali', 'label'],
      },
      {
        stableId: 'products.variants_sizes',
        id: 'product_variants',
        groupId: 'products.group',
        groupEn: 'Product Management',
        groupBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
        titleEn: 'Variants & Sizes',
        titleBn: 'ভ্যারিয়েন্ট ও সাইজ',
        iconName: 'Layers',
        routeName: 'products.variants_sizes',
        url: '/products/variants-sizes',
        componentName: 'ProductsRouter -> VariantsBundlesView + Attributes',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Product Management', 'Variants & Sizes'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'প্রোডাক্ট ম্যানেজমেন্ট', 'ভ্যারিয়েন্ট ও সাইজ'],
        keywords: ['variants', 'sizes', 'colors', 'bundles', 'attributes', 'fabric'],
      },
      {
        stableId: 'products.size_guides',
        id: 'size_guide_management',
        groupId: 'products.group',
        groupEn: 'Product Management',
        groupBn: 'প্রোডাক্ট ম্যানেজমেন্ট',
        titleEn: 'Size Guides',
        titleBn: 'সাইজ গাইড',
        iconName: 'Ruler',
        routeName: 'products.size_guides',
        url: '/products/size-guides',
        componentName: 'ProductsRouter -> Size Guide Management',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Product Management', 'Size Guides'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'প্রোডাক্ট ম্যানেজমেন্ট', 'সাইজ গাইড'],
        keywords: ['size chart', 'size guide', 'measurements', '34-56'],
      },
    ],
  },
  {
    groupId: 'inventory.group',
    order: 2,
    titleEn: 'Inventory Management',
    titleBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
    iconName: 'Warehouse',
    items: [
      {
        stableId: 'inventory.overview',
        id: 'inventory_overview',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Inventory Overview',
        titleBn: 'ইনভেন্টরি ওভারভিউ',
        iconName: 'LayoutDashboard',
        routeName: 'inventory.overview',
        url: '/inventory/overview',
        componentName: 'ProductsRouter -> Inventory Overview',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Inventory Overview'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'ইনভেন্টরি ওভারভিউ'],
        keywords: ['stock', 'summary', 'valuation', 'quarantine', 'audit'],
      },
      {
        stableId: 'inventory.ledger',
        id: 'stock_ledger',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Stock Ledger',
        titleBn: 'স্টক লেজার',
        iconName: 'BookOpen',
        routeName: 'inventory.ledger',
        url: '/inventory/stock-ledger',
        componentName: 'ProductsRouter -> Stock Ledger & Movements',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Stock Ledger'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'স্টক লেজার'],
        keywords: ['ledger', 'movements', 'history', 'in', 'out', 'analyzer'],
      },
      {
        stableId: 'inventory.low_stock',
        id: 'low_stock_alerts',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Low Stock Alerts',
        titleBn: 'কম স্টক সতর্কতা',
        iconName: 'AlertTriangle',
        routeName: 'inventory.low_stock',
        url: '/inventory/low-stock',
        componentName: 'ProductsRouter -> Low Stock Alerts',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Low Stock Alerts'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'কম স্টক সতর্কতা'],
        keywords: ['low stock', 'out of stock', 'alerts', 'restock', 'threshold'],
      },
      {
        stableId: 'inventory.transfer',
        id: 'stock_transfers',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Stock Transfer',
        titleBn: 'স্টক ট্রান্সফার',
        iconName: 'ArrowLeftRight',
        routeName: 'inventory.transfer',
        url: '/inventory/stock-transfer',
        componentName: 'ProductsRouter -> Stock Transfers',
        permission: 'stock.adjust',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Stock Transfer'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'স্টক ট্রান্সফার'],
        keywords: ['transfer', 'warehouse', 'showroom', 'branch'],
      },
      {
        stableId: 'inventory.adjustment',
        id: 'stock_adjustment',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Stock Adjustment',
        titleBn: 'স্টক এডজাস্টমেন্ট',
        iconName: 'Wrench',
        routeName: 'inventory.adjustment',
        url: '/inventory/stock-adjustment',
        componentName: 'ProductsRouter -> Stock Adjustment',
        permission: 'stock.adjust',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Stock Adjustment'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'স্টক এডজাস্টমেন্ট'],
        keywords: ['adjust', 'damage', 'correction', 'missing', 'recount'],
      },
      {
        stableId: 'inventory.locations',
        id: 'warehouses',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Locations',
        titleBn: 'লোকেশন',
        iconName: 'Warehouse',
        routeName: 'inventory.locations',
        url: '/inventory/locations',
        componentName: 'ProductsRouter -> Locations (Warehouses & Showrooms)',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Locations'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'লোকেশন'],
        keywords: ['locations', 'warehouses', 'showrooms', 'outlets', 'hub'],
      },
      {
        stableId: 'inventory.suppliers',
        id: 'suppliers',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Suppliers',
        titleBn: 'সাপ্লায়ার',
        iconName: 'Users',
        routeName: 'inventory.suppliers',
        url: '/inventory/suppliers',
        componentName: 'ProductsRouter -> Suppliers Directory',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Suppliers'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'সাপ্লায়ার'],
        keywords: ['suppliers', 'vendors', 'mills', 'due'],
      },
      {
        stableId: 'inventory.purchase_orders',
        id: 'purchase_orders',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Purchase Orders',
        titleBn: 'পারচেজ অর্ডার',
        iconName: 'ClipboardList',
        routeName: 'inventory.purchase_orders',
        url: '/inventory/purchase-orders',
        componentName: 'ProductsRouter -> Purchase Orders',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Purchase Orders'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'পারচেজ অর্ডার'],
        keywords: ['po', 'purchase', 'buying', 'orders'],
      },
      {
        stableId: 'inventory.receiving',
        id: 'goods_received',
        groupId: 'inventory.group',
        groupEn: 'Inventory Management',
        groupBn: 'ইনভেন্টরি ম্যানেজমেন্ট',
        titleEn: 'Stock Receiving',
        titleBn: 'স্টক রিসিভিং',
        iconName: 'PackageCheck',
        routeName: 'inventory.receiving',
        url: '/inventory/receiving',
        componentName: 'ProductsRouter -> Stock Receiving (GRN) & Inspection',
        permission: 'products.manage',
        breadcrumbEn: ['Products & Inventory', 'Inventory Management', 'Stock Receiving'],
        breadcrumbBn: ['পণ্য ও ইনভেন্টরি', 'ইনভেন্টরি ম্যানেজমেন্ট', 'স্টক রিসিভিং'],
        keywords: ['grn', 'receiving', 'inspection', 'quarantine'],
      },
    ],
  },
];

export const PRODUCTS_INVENTORY_MENU_PAGES: ProductInventoryNavItem[] =
  PRODUCTS_INVENTORY_GROUPS.flatMap((g) => g.items);

export const PRODUCTS_INVENTORY_STABLE_ALIASES: Record<string, string> = {
  'products.catalog': 'product_catalogue',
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
  products: 'products.group',
  product_catalogue: 'products.group',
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
  suppliers: 'inventory.group',
  purchase_orders: 'inventory.group',
  goods_received: 'inventory.group',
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
