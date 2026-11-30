/**
 * ALVINA ERP - MASTER NAVIGATION STRUCTURE (§3 & §4)
 * Exact 15 Main Menus, restructured Submenus, Lucide icon identifiers,
 * Menu 05 visual sub-groups, standalone Notifications item, and full legacy ROUTE_ALIASES resolution.
 */

import {
  WEBSITE_GROUPS,
  WEBSITE_MENU_PAGES,
  WEBSITE_SIDEBAR_MENU_PAGES,
  WEBSITE_STABLE_ROUTE_ALIASES,
  getWebsiteGroupForPage,
} from './websiteNavigation';
import {
  PRODUCTS_INVENTORY_MENU_PAGES,
  PRODUCTS_INVENTORY_STABLE_ALIASES,
} from './productsInventoryNavigation';
import {
  COURIER_DELIVERY_MENU_PAGES,
  COURIER_DELIVERY_STABLE_ALIASES,
} from './courierDeliveryNavigation';
import {
  BEAUTY_PARLOUR_MENU_PAGES,
  BEAUTY_PARLOUR_ROUTE_ALIASES,
} from './beautyParlourNavigation';
import {
  DRESS_MENU_PAGES,
  SKINCARE_MENU_PAGES,
  DRESS_SKINCARE_ROUTE_ALIASES,
} from './divisionNavigation';

export type MainMenuId =
  | 'overview'
  | 'orders'
  | 'website'
  | 'sales-pos'
  | 'products'
  | 'purchase'
  | 'delivery'
  | 'customers'
  | 'reports'
  | 'payments'
  | 'hr-staff'
  | 'integrations'
  | 'settings';

export interface NavPageItem {
  id: string;
  titleEn: string;
  titleBn: string;
  iconName: string;
  groupEn?: string;
  groupBn?: string;
  badge?: number;
  keywords?: string[];
}

export interface MainMenuDefinition {
  id: MainMenuId;
  order: number;
  titleEn: string;
  titleBn: string;
  iconName: string;
  colorClass: string;
  isStandalone?: boolean;
  standalonePageId?: string;
  pages: NavPageItem[];
}

/**
 * Maps legacy / shortcut route IDs to canonical 15-menu page IDs so that
 * Sidebar active highlight, breadcrumbs, RBAC checks, and deep links never break.
 */
export const ROUTE_ALIASES: Record<string, string> = {
  // Overview
  overview: 'dashboard',
  sales_analytics: 'business_analytics',
  live_activity: 'live_activity_summary',
  // Beauty Parlour
  ...BEAUTY_PARLOUR_ROUTE_ALIASES,
  // Dress & Skincare
  ...DRESS_SKINCARE_ROUTE_ALIASES,
  // Website (includes moved Website Cart Products, Website Customers, Feedback & Stable Dot Aliases)
  ...WEBSITE_STABLE_ROUTE_ALIASES,
  websites: 'website_overview',
  website_domains: 'website_settings',
  homepage_management: 'website_overview',
  website_navigation: 'website_header',
  website_policies: 'website_content',
  category_page_design: 'website_catalogue',
  product_page_design: 'website_catalogue',
  checkout_design: 'website_payments_delivery',
  website_footer: 'website_header',
  seo_management: 'website_seo_search',
  site_assets: 'website_header',
  website_catalogue_mkt: 'website_catalogue',
  customer_reviews_mkt: 'website_reviews',
  websiteLeads: 'website_leads',
  website_registered_customers: 'website_customers',
  abandoned_carts: 'website_cart_products',
  pixels: 'analytics_tracking',
  website_preview: 'website_overview',
  publishing_history: 'website_content',
  image_manager: 'media_library',
  imageManager: 'media_library',
  website_pages: 'website_content',
  // Orders (removed manual_order_list & showroom_orders cleanly aliased to all_orders)
  orders: 'all_orders',
  create_order: 'manual_orders',
  manualOrder: 'manual_orders',
  manual_order_list: 'all_orders',
  showroom_orders: 'all_orders',
  exchange: 'exchange_requests',
  pending_orders: 'all_orders',
  confirmed_orders: 'all_orders',
  processing_orders: 'all_orders',
  ready_to_ship: 'all_orders',
  shipped_orders: 'all_orders',
  delivered_orders: 'all_orders',
  hold_orders: 'all_orders',
  cancelled_orders: 'all_orders',
  returned_orders: 'all_orders',
  failed_deliveries: 'all_orders',
  // Showroom Sales / POS
  pos: 'new_sale',
  new_pos_sale: 'new_sale',
  new_showroom_sale: 'new_sale',
  counter_billing: 'new_sale',
  pos_overview: 'pos_dashboard',
  pos_terminal_dashboard: 'pos_dashboard',
  pos_reports: 'pos_dashboard',
  showroom_overview: 'pos_dashboard',
  showroom_sales: 'sales_history',
  pos_held_bills: 'held_bills',
  showroom_held_bills: 'held_bills',
  pos_sessions: 'cashier_sessions',
  showroom_sessions: 'cashier_sessions',
  pos_cash_handover: 'cash_handover',
  showroom_returns: 'pos_returns',
  showroom_stock_requests: 'stock_requests',
  pos_stock_requests: 'stock_requests',
  showroom_customers: 'all_customers',
  // Products & Inventory (2-Group Architecture: Product Management + Inventory Management)
  ...PRODUCTS_INVENTORY_STABLE_ALIASES,
  products: 'product_catalogue',
  categories: 'categories_brands',
  collections: 'categories_brands',
  brands: 'categories_brands',
  variants: 'product_variants',
  bundles: 'product_variants',
  product_attributes: 'product_variants',
  stockAudit: 'inventory_overview',
  stock_audit: 'inventory_overview',
  priceHistory: 'product_catalogue',
  price_history: 'product_catalogue',
  // Courier & Delivery (7-Submenu Architecture + Stable Dot IDs + Legacy Redirects)
  ...COURIER_DELIVERY_STABLE_ALIASES,
  // Customers & CRM (11 dedicated submenus + legacy alias preservation)
  crm: 'all_customers',
  customers: 'all_customers',
  customer_list: 'all_customers',
  referrals: 'referral_management',
  vip_customers: 'all_customers',
  customer_details: 'customer_360',
  customer_statements: 'customer_360',
  customer_support: 'customer_notes',
  tickets: 'customer_notes',
  fraud_check: 'fraud_checker',
  import_customers: 'customer_import',
  crm_flash_sales: 'discount_campaigns',
  crm_gift_cards: 'discount_campaigns',
  crm_loyalty: 'discount_campaigns',
  crm_campaigns: 'discount_campaigns',
  crm_affiliates: 'marketing_referrals',
  // Landing Pages
  landings: 'all_landing_pages',
  'landing_pages.all': 'all_landing_pages',
  'landing_pages.create': 'create_landing_page',
  'landing_pages.import': 'import_landing_page',
  'landing_pages.templates': 'landing_templates',
  'landing_pages.builder': 'visual_builder',
  'landing_pages.analytics': 'landing_analytics',
  landing_settings: 'all_landing_pages',
  landing_leads: 'landing_analytics',
  landing_history: 'all_landing_pages',
  // Marketing
  marketing: 'marketing_dashboard',
  marketing_overview: 'marketing_dashboard',
  coupons: 'promo_codes_coupons',
  flashSales: 'discount_campaigns',
  giftCards: 'discount_campaigns',
  loyalty: 'discount_campaigns',
  campaigns: 'discount_campaigns',
  marketing_campaigns: 'discount_campaigns',
  affiliates: 'marketing_referrals',
  social_inbox: 'marketing_dashboard',
  email_marketing: 'marketing_newsletter',
  marketing_email: 'marketing_newsletter',
  sms_marketing: 'marketing_dashboard',
  automations: 'marketing_automations',
  audiences: 'marketing_audiences',
  forms: 'marketing_forms',
  ads_channels: 'marketing_channels',
  marketing_ads_channels: 'marketing_channels',
  calendar: 'marketing_calendar',
  // Payments & Finance
  reports: 'financial_dashboard',
  accounting: 'financial_dashboard',
  reportsAccounting: 'financial_dashboard',
  payments_overview: 'financial_dashboard',
  payment_methods: 'payment_verification',
  expenses: 'expense_entries',
  receipts: 'transactions',
  failed_payments: 'payment_verification',
  payouts_transfers: 'bank_settlement_accounts',
  disputes_chargebacks: 'payment_verification',
  customer_vendor_dues: 'supplier_payments',
  payables: 'supplier_payments',
  receivables: 'cod_settlements_pay',
  cash_management: 'accounts_cashbook',
  financial_ledger: 'financial_audit_logs',
  financial_reports: 'profit_loss',
  accounting_reports: 'profit_loss',
  coa: 'chart_of_accounts',
  journal: 'journal_entries',
  tax: 'tax_management',
  vat: 'tax_management',
  budget: 'finance_budget',
  // HR & Staff
  staff: 'staff_directory',
  hr_overview: 'hr_dashboard',
  approvals: 'hr_dashboard',
  internal_approvals: 'hr_dashboard',
  operational_tasks: 'hr_dashboard',
  my_attendance: 'attendance',
  shift_management: 'attendance',
  recruitment: 'hr_recruitment',
  onboarding: 'hr_onboarding',
  training: 'hr_training',
  employee_documents: 'hr_documents',
  self_service: 'hr_self_service',
  offboarding: 'hr_offboarding',
  // Reports
  report_return_exchange: 'report_profit_loss',
  report_cod_collection: 'report_courier_performance',
  // Purchase Module aliases
  purchase: 'purchase_orders',
  'purchase.orders': 'purchase_orders',
  'purchase.receiving': 'goods_received',
  'purchase.list': 'purchase_list',
  'purchase.suppliers': 'suppliers',
  // Integrations & Settings
  integrations: 'integration_management',
  settings: 'general_settings',
  returns: 'return_requests',
  payment_methods_gateways: 'payment_settings',
  payment_gateways: 'payment_settings',
  supabase: 'system_health',
  database_storage: 'system_health',
  developer_documentation: 'api_docs',
  integration_connections: 'integration_connections',
  connections: 'integration_connections',
  api_tokens: 'api_key_management',
  endpoints: 'api_configuration',
  request_logs: 'api_request_logs',
  error_logs: 'api_error_logs',
  sync_logs: 'integration_sync_logs',
  social_login: 'authentication_security',
  apiWebhooks: 'webhooks',
  theme: 'general_settings',
  language_localization: 'language_region_settings',
  language_region: 'language_region_settings',
  maintenance: 'maintenance_settings',
  maintenance_mode: 'maintenance_settings',
  notification_communication: 'notification_settings',
  documents: 'business_profile',
  business_documents: 'business_profile',
  activity_audit_logs: 'system_health',
  whats_new_release_notes: 'system_health',
  outlets_showrooms: 'business_profile',
  merchants: 'business_profile',
  business_activity_records: 'system_health',
};

export function resolveCanonicalPageId(pageId: string): string {
  return ROUTE_ALIASES[pageId] || pageId;
}

export const MAIN_MENUS: MainMenuDefinition[] = [
  {
    id: 'overview',
    order: 1,
    titleEn: 'Dashboard',
    titleBn: 'ড্যাশবোর্ড',
    iconName: 'LayoutDashboard',
    colorClass: 'text-[#0F2342]',
    isStandalone: true,
    standalonePageId: 'dashboard',
    pages: [
      { id: 'dashboard', titleEn: 'Dashboard', titleBn: 'ড্যাশবোর্ড', iconName: 'LayoutDashboard', keywords: ['kpi', 'overview', 'dashboard', 'sales', 'analytics', 'live', 'activity'] },
    ],
  },
  {
    id: 'orders',
    order: 2,
    titleEn: 'Orders',
    titleBn: 'অর্ডারসমূহ',
    iconName: 'ShoppingCart',
    colorClass: 'text-[#0F2342]',
    pages: [
      { id: 'all_orders', titleEn: 'All Orders', titleBn: 'সকল অর্ডার', iconName: 'ListOrdered', keywords: ['list', 'filter', 'pipeline'] },
      { id: 'manual_orders', titleEn: 'New Order', titleBn: 'নতুন অর্ডার', iconName: 'PlusCircle', keywords: ['add', 'create', 'manual', 'approve'] },
      { id: 'exchange_requests', titleEn: 'Exchange', titleBn: 'এক্সচেঞ্জ', iconName: 'Repeat2', keywords: ['exchange', 'two-way', 'receiving', 'swap'] },
      { id: 'preorders', titleEn: 'Preorders', titleBn: 'প্রি-অর্ডার', iconName: 'Clock', keywords: ['preorder', 'advance'] },
      { id: 'order_sources', titleEn: 'Order Sources', titleBn: 'অর্ডার সোর্স', iconName: 'Share2', keywords: ['facebook', 'whatsapp', 'instagram'] },
      { id: 'deleted_orders', titleEn: 'Deleted Orders', titleBn: 'ডিলিট করা অর্ডার', iconName: 'Trash2', keywords: ['trash', 'restore', 'deleted'] },
      { id: 'order_audit_history', titleEn: 'Order History', titleBn: 'অর্ডার হিস্টোরি', iconName: 'History', keywords: ['audit', 'log', 'timeline'] },
    ],
  },
  {
    id: 'website',
    order: 3,
    titleEn: 'Website',
    titleBn: 'ওয়েবসাইট',
    iconName: 'Globe',
    colorClass: 'text-[#EC4899]',
    pages: WEBSITE_SIDEBAR_MENU_PAGES,
  },
  {
    id: 'sales-pos',
    order: 4,
    titleEn: 'Showroom Sales',
    titleBn: 'শোরুম সেলস',
    iconName: 'Store',
    colorClass: 'text-emerald-600',
    pages: [
      { id: 'pos_dashboard', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutGrid', keywords: ['showroom', 'overview', 'kpi'] },
      { id: 'new_sale', titleEn: 'New Sale', titleBn: 'নতুন সেল', iconName: 'PlusSquare', keywords: ['sale', 'counter', 'pos', 'barcode'] },
      { id: 'sales_history', titleEn: 'Sales', titleBn: 'সেলস', iconName: 'Receipt', keywords: ['invoices', 'transactions', 'sales'] },
      { id: 'held_bills', titleEn: 'Held Bills', titleBn: 'হেল্ড বিল', iconName: 'Clock', keywords: ['hold', 'parked', 'bills'] },
      { id: 'pos_returns', titleEn: 'Returns & Exchanges', titleBn: 'রিটার্ন ও এক্সচেঞ্জ', iconName: 'Undo2', keywords: ['return', 'exchange'] },
      { id: 'cashier_sessions', titleEn: 'Sessions', titleBn: 'সেশনস', iconName: 'KeyRound', keywords: ['shift', 'opening', 'closing', 'sessions'] },
      { id: 'cash_handover', titleEn: 'Cash Handover', titleBn: 'ক্যাশ হ্যান্ডওভার', iconName: 'Banknote', keywords: ['deposit', 'handover', 'approval'] },
      { id: 'showroom_inventory', titleEn: 'Inventory', titleBn: 'ইনভেন্টরি', iconName: 'Boxes', keywords: ['inventory', 'dress', 'skincare', 'stock', 'showroom'] },
      { id: 'stock_requests', titleEn: 'Stock Requests', titleBn: 'স্টক রিকোয়েস্ট', iconName: 'PackageCheck', keywords: ['stock', 'request', 'transfer', 'showroom'] },
    ],
  },
  {
    id: 'products',
    order: 5,
    titleEn: 'Products & Inventory',
    titleBn: 'পণ্য ও ইনভেন্টরি',
    iconName: 'Package',
    colorClass: 'text-indigo-600',
    pages: PRODUCTS_INVENTORY_MENU_PAGES,
  },
  {
    id: 'purchase',
    order: 6,
    titleEn: 'Purchase',
    titleBn: 'পারচেজ',
    iconName: 'ClipboardList',
    colorClass: 'text-amber-600',
    pages: [
      { id: 'purchase_orders', titleEn: 'Purchase Order', titleBn: 'পারচেজ অর্ডার', iconName: 'ClipboardList', keywords: ['po', 'purchase', 'order', 'create'] },
      { id: 'goods_received', titleEn: 'Purchase Receiving', titleBn: 'পারচেজ রিসিভিং', iconName: 'PackageCheck', keywords: ['grn', 'receiving', 'inspection'] },
      { id: 'purchase_list', titleEn: 'Purchase List', titleBn: 'পারচেজ তালিকা', iconName: 'ListOrdered', keywords: ['list', 'history', 'po list', 'purchases'] },
      { id: 'suppliers', titleEn: 'Supplier', titleBn: 'সাপ্লায়ার', iconName: 'Users', keywords: ['suppliers', 'vendors', 'mills', 'due'] },
    ],
  },
  {
    id: 'delivery',
    order: 7,
    titleEn: 'Courier & Delivery',
    titleBn: 'কুরিয়ার ও ডেলিভারি',
    iconName: 'Truck',
    colorClass: 'text-sky-600',
    pages: COURIER_DELIVERY_MENU_PAGES,
  },
  {
    id: 'customers',
    order: 8,
    titleEn: 'Customers & CRM',
    titleBn: 'কাস্টমার ও সিআরএম',
    iconName: 'Users',
    colorClass: 'text-[#831843]',
    pages: [
      { id: 'all_customers', titleEn: 'Customer List', titleBn: 'কাস্টমার তালিকা', iconName: 'Users', groupEn: 'Customers', groupBn: 'কাস্টমার', keywords: ['all customers', 'directory', 'phone', 'unified'] },
      { id: 'add_customer', titleEn: 'Add Customer', titleBn: 'নতুন কাস্টমার', iconName: 'UserPlus', groupEn: 'Customers', groupBn: 'কাস্টমার', keywords: ['add customer', 'create customer', 'new customer'] },
      { id: 'customer_360', titleEn: 'Customer 360', titleBn: 'কাস্টমার ৩৬০', iconName: 'UserCheck', keywords: ['360', 'profile', 'orders', 'history'] },
      { id: 'purchase_history', titleEn: 'Purchase History', titleBn: 'ক্রয় ইতিহাস', iconName: 'ShoppingBag', keywords: ['orders', 'history', 'purchases'] },
      { id: 'customer_segments', titleEn: 'Segments', titleBn: 'সেগমেন্ট', iconName: 'PieChart', keywords: ['segments', 'cohorts', 'new', 'regular', 'vip', 'inactive'] },
      { id: 'customer_groups', titleEn: 'Groups', titleBn: 'গ্রুপ', iconName: 'FolderKanban', keywords: ['groups', 'vip', 'wholesale', 'facebook'] },
      { id: 'customer_reviews', titleEn: 'Reviews', titleBn: 'রিভিউ', iconName: 'MessageSquare', keywords: ['reviews', 'rating', 'moderation'] },
      { id: 'customer_notes', titleEn: 'Notes', titleBn: 'নোটস', iconName: 'StickyNote', keywords: ['notes', 'followup', 'feedback'] },
      { id: 'referral_management', titleEn: 'Referrals', titleBn: 'রেফারেল', iconName: 'GitBranch', keywords: ['referral', 'rewards'] },
      { id: 'customer_discounts', titleEn: 'Discounts', titleBn: 'ডিসকাউন্ট', iconName: 'Percent', keywords: ['discount', 'coupon', 'offer'] },
      { id: 'fraud_checker', titleEn: 'Fraud Check', titleBn: 'ফ্রড চেক', iconName: 'ShieldAlert', keywords: ['fraud', 'risk', 'block'] },
      { id: 'customer_import', titleEn: 'Import', titleBn: 'ইমপোর্ট', iconName: 'Upload', keywords: ['import', 'csv', 'excel', 'xlsx'] },
    ],
  },
  {
    id: 'reports',
    order: 9,
    titleEn: 'Reports & Analytics',
    titleBn: 'রিপোর্ট ও অ্যানালিটিক্স',
    iconName: 'ChartNoAxesCombined',
    colorClass: 'text-[#0F2342]',
    pages: [
      { id: 'reports_overview', titleEn: 'Business Overview', titleBn: 'বিজনেস ওভারভিউ', iconName: 'ChartNoAxesCombined', keywords: ['executive', 'summary', 'business overview'] },
      { id: 'report_sales', titleEn: 'Sales Report', titleBn: 'সেলস রিপোর্ট', iconName: 'TrendingUp', groupEn: 'Sales & Orders', groupBn: 'সেলস ও অর্ডার', keywords: ['sales', 'revenue'] },
      { id: 'report_website_vs_manual', titleEn: 'Order Report', titleBn: 'অর্ডার রিপোর্ট', iconName: 'ShoppingCart', groupEn: 'Sales & Orders', groupBn: 'সেলস ও অর্ডার', keywords: ['orders', 'channel'] },
      { id: 'report_showroom_sales', titleEn: 'POS Report', titleBn: 'পিওএস রিপোর্ট', iconName: 'Store', groupEn: 'Sales & Orders', groupBn: 'সেলস ও অর্ডার', keywords: ['showroom', 'counter'] },
      { id: 'report_profit_loss', titleEn: 'Profit & Loss Report', titleBn: 'লাভ-ক্ষতি রিপোর্ট', iconName: 'Scale', groupEn: 'Finance', groupBn: 'ফাইন্যান্স', keywords: ['pnl', 'margin'] },
      { id: 'report_expense', titleEn: 'Financial Report', titleBn: 'ফাইন্যান্স রিপোর্ট', iconName: 'Wallet', groupEn: 'Finance', groupBn: 'ফাইন্যান্স', keywords: ['expense', 'cashflow', 'financial'] },
      { id: 'report_product_performance', titleEn: 'Product Report', titleBn: 'পণ্য রিপোর্ট', iconName: 'Package', groupEn: 'Products & Inventory', groupBn: 'পণ্য ও ইনভেন্টরি', keywords: ['top_sku', 'products'] },
      { id: 'report_inventory_valuation', titleEn: 'Inventory Report', titleBn: 'ইনভেন্টরি রিপোর্ট', iconName: 'Boxes', groupEn: 'Products & Inventory', groupBn: 'পণ্য ও ইনভেন্টরি', keywords: ['stock', 'valuation'] },
      { id: 'report_customer_vip', titleEn: 'Customer Report', titleBn: 'কাস্টমার রিপোর্ট', iconName: 'Users', groupEn: 'Customers & Growth', groupBn: 'কাস্টমার ও গ্রোথ', keywords: ['vip', 'retention'] },
      { id: 'report_referrals', titleEn: 'Referral Report', titleBn: 'রেফারেল রিপোর্ট', iconName: 'GitBranch', groupEn: 'Customers & Growth', groupBn: 'কাস্টমার ও গ্রোথ', keywords: ['referrals', 'rewards'] },
      { id: 'report_marketing_roi', titleEn: 'Marketing Report', titleBn: 'মার্কেটিং রিপোর্ট', iconName: 'Megaphone', groupEn: 'Customers & Growth', groupBn: 'কাস্টমার ও গ্রোথ', keywords: ['campaigns', 'roi'] },
      { id: 'report_landing_conversion', titleEn: 'Landing Page Report', titleBn: 'ল্যান্ডিং পেজ রিপোর্ট', iconName: 'PanelsTopLeft', groupEn: 'Customers & Growth', groupBn: 'কাস্টমার ও গ্রোথ', keywords: ['conversion', 'funnel'] },
      { id: 'report_courier_performance', titleEn: 'Courier Report', titleBn: 'কুরিয়ার রিপোর্ট', iconName: 'Truck', groupEn: 'Operations', groupBn: 'অপারেশনস', keywords: ['courier', 'cod'] },
      { id: 'report_staff_performance', titleEn: 'Staff Performance Report', titleBn: 'স্টাফ পারফরম্যান্স রিপোর্ট', iconName: 'UsersRound', groupEn: 'Operations', groupBn: 'অপারেশনস', keywords: ['staff', 'kpi'] },
      { id: 'report_beauty_parlour', titleEn: 'Beauty Parlour Report', titleBn: 'বিউটি পার্লার রিপোর্ট', iconName: 'Sparkles', groupEn: 'Beauty Parlour', groupBn: 'বিউটি পার্লার', keywords: ['beauty', 'parlour', 'bookings', 'salon', 'services'] },
    ],
  },
  {
    id: 'payments',
    order: 10,
    titleEn: 'Payments & Finance',
    titleBn: 'পেমেন্ট ও ফাইন্যান্স',
    iconName: 'Wallet',
    colorClass: 'text-emerald-600',
    pages: [
      { id: 'financial_dashboard', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['finance', 'cashflow', 'overview', 'dashboard'] },
      { id: 'transactions', titleEn: 'Transactions', titleBn: 'লেনদেন', iconName: 'ArrowLeftRight', keywords: ['payments', 'trx', 'transactions'] },
      { id: 'payment_verification', titleEn: 'Methods', titleBn: 'মেথডস', iconName: 'CreditCard', groupEn: 'Payments & Reconciliation', groupBn: 'পেমেন্ট ও রিকনসিলিয়েশন', keywords: ['bkash', 'nagad', 'verify', 'methods', 'gateway'] },
      { id: 'reconciliation', titleEn: 'Reconcile', titleBn: 'রিকনসাইল', iconName: 'Scale', groupEn: 'Payments & Reconciliation', groupBn: 'পেমেন্ট ও রিকনসিলিয়েশন', keywords: ['statement', 'match', 'reconcile'] },
      { id: 'supplier_payments', titleEn: 'Payables', titleBn: 'প্রদেয় (Payables)', iconName: 'Building2', groupEn: 'Payments & Reconciliation', groupBn: 'পেমেন্ট ও রিকনসিলিয়েশন', keywords: ['vendors', 'payable', 'suppliers'] },
      { id: 'cod_settlements_pay', titleEn: 'Receivables', titleBn: 'পাওনা (Receivables)', iconName: 'HandCoins', groupEn: 'Payments & Reconciliation', groupBn: 'পেমেন্ট ও রিকনসিলিয়েশন', keywords: ['cod', 'receivable', 'settlements'] },
      { id: 'refunds', titleEn: 'Refunds', titleBn: 'রিফান্ড', iconName: 'RotateCcw', groupEn: 'Payments & Reconciliation', groupBn: 'পেমেন্ট ও রিকনসিলিয়েশন', keywords: ['refund', 'returns'] },
      { id: 'income_entries', titleEn: 'Income', titleBn: 'আয়', iconName: 'TrendingUp', groupEn: 'Income & Expenses', groupBn: 'আয় ও ব্যয়', keywords: ['revenue', 'income'] },
      { id: 'expense_entries', titleEn: 'Expenses', titleBn: 'ব্যয়', iconName: 'TrendingDown', groupEn: 'Income & Expenses', groupBn: 'আয় ও ব্যয়', keywords: ['costs', 'expenses'] },
      { id: 'expense_categories', titleEn: 'Categories', titleBn: 'ক্যাটাগরি', iconName: 'Tags', groupEn: 'Income & Expenses', groupBn: 'আয় ও ব্যয়', keywords: ['expense_categories', 'categories'] },
      { id: 'accounts_cashbook', titleEn: 'Cash', titleBn: 'ক্যাশ', iconName: 'Banknote', groupEn: 'Cash & Banking', groupBn: 'ক্যাশ ও ব্যাংকিং', keywords: ['cashbook', 'petty_cash', 'cash'] },
      { id: 'bank_settlement_accounts', titleEn: 'Accounts', titleBn: 'অ্যাকাউন্টস', iconName: 'Landmark', groupEn: 'Cash & Banking', groupBn: 'ক্যাশ ও ব্যাংকিং', keywords: ['bank', 'bkash', 'nagad', 'mfs', 'accounts'] },
      { id: 'financial_audit_logs', titleEn: 'Ledger', titleBn: 'লেজার', iconName: 'BookOpen', groupEn: 'Accounting', groupBn: 'অ্যাকাউন্টিং', keywords: ['ledger', 'audit'] },
      { id: 'chart_of_accounts', titleEn: 'Chart of Accounts', titleBn: 'চার্ট অব অ্যাকাউন্টস', iconName: 'ListTree', groupEn: 'Accounting', groupBn: 'অ্যাকাউন্টিং', keywords: ['coa', 'chart of accounts', 'asset', 'liability', 'equity'] },
      { id: 'journal_entries', titleEn: 'Journal Entries', titleBn: 'জার্নাল এন্ট্রি', iconName: 'NotebookPen', groupEn: 'Accounting', groupBn: 'অ্যাকাউন্টিং', keywords: ['journal', 'debit', 'credit', 'voucher', 'double entry'] },
      { id: 'tax_management', titleEn: 'Tax', titleBn: 'ট্যাক্স', iconName: 'ReceiptText', groupEn: 'Tax & Budget', groupBn: 'ট্যাক্স ও বাজেট', keywords: ['tax', 'vat', 'challan', 'bin'] },
      { id: 'finance_budget', titleEn: 'Budget', titleBn: 'বাজেট', iconName: 'ChartColumnIncreasing', groupEn: 'Tax & Budget', groupBn: 'ট্যাক্স ও বাজেট', keywords: ['budget', 'variance', 'limit', 'forecast'] },
      { id: 'profit_loss', titleEn: 'Reports', titleBn: 'রিপোর্টস', iconName: 'FileChartColumn', keywords: ['pnl', 'profit_loss', 'accounting reports', 'balance sheet', 'trial balance'] },
    ],
  },
  {
    id: 'hr-staff',
    order: 11,
    titleEn: 'Staff & HR',
    titleBn: 'স্টাফ ও এইচআর',
    iconName: 'UsersRound',
    colorClass: 'text-sky-600',
    pages: [
      { id: 'hr_dashboard', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['hr', 'overview', 'dashboard', 'tasks', 'approvals'] },
      { id: 'staff_directory', titleEn: 'Staff List', titleBn: 'স্টাফ তালিকা', iconName: 'Users', groupEn: 'Staff', groupBn: 'স্টাফ', keywords: ['employees', 'staff', 'directory'] },
      { id: 'add_staff', titleEn: 'Add Staff', titleBn: 'নতুন স্টাফ', iconName: 'UserPlus', groupEn: 'Staff', groupBn: 'স্টাফ', keywords: ['hire', 'create', 'new staff'] },
      { id: 'hr_recruitment', titleEn: 'Recruitment', titleBn: 'রিক্রুটমেন্ট', iconName: 'UserSearch', groupEn: 'Recruitment', groupBn: 'রিক্রুটমেন্ট', keywords: ['vacancies', 'candidates', 'interview', 'hiring'] },
      { id: 'hr_onboarding', titleEn: 'Onboarding', titleBn: 'অনবোর্ডিং', iconName: 'ClipboardCheck', groupEn: 'Recruitment', groupBn: 'রিক্রুটমেন্ট', keywords: ['joining', 'checklist', 'orientation'] },
      { id: 'hr_offboarding', titleEn: 'Offboarding', titleBn: 'অফবোর্ডিং', iconName: 'UserMinus', groupEn: 'Recruitment', groupBn: 'রিক্রুটমেন্ট', keywords: ['resignation', 'termination', 'exit', 'clearance'] },
      { id: 'roles_matrix', titleEn: 'Roles', titleBn: 'রোলস', iconName: 'Shield', groupEn: 'Access Control', groupBn: 'অ্যাক্সেস কন্ট্রোল', keywords: ['roles', 'definitions'] },
      { id: 'roles_permissions', titleEn: 'Permissions', titleBn: 'পারমিশন', iconName: 'KeyRound', groupEn: 'Access Control', groupBn: 'অ্যাক্সেস কন্ট্রোল', keywords: ['rbac', 'permissions', 'matrix'] },
      { id: 'attendance', titleEn: 'Attendance', titleBn: 'উপস্থিতি', iconName: 'CalendarCheck', groupEn: 'Attendance & Leave', groupBn: 'উপস্থিতি ও ছুটি', keywords: ['checkin', 'shift', 'attendance'] },
      { id: 'leave_management', titleEn: 'Leave', titleBn: 'ছুটি', iconName: 'CalendarX', groupEn: 'Attendance & Leave', groupBn: 'উপস্থিতি ও ছুটি', keywords: ['leave', 'vacation', 'off days'] },
      { id: 'payroll', titleEn: 'Payroll', titleBn: 'পে-রোল', iconName: 'Wallet', keywords: ['salary', 'payroll', 'payslip'] },
      { id: 'staff_performance', titleEn: 'Performance', titleBn: 'পারফরম্যান্স', iconName: 'Target', groupEn: 'Performance & Training', groupBn: 'পারফরম্যান্স ও ট্রেইনিং', keywords: ['kpi', 'sales', 'performance', 'evaluation'] },
      { id: 'hr_training', titleEn: 'Training', titleBn: 'ট্রেইনিং', iconName: 'GraduationCap', groupEn: 'Performance & Training', groupBn: 'পারফরম্যান্স ও ট্রেইনিং', keywords: ['training', 'assessment', 'skills'] },
      { id: 'hr_documents', titleEn: 'Documents', titleBn: 'ডকুমেন্টস', iconName: 'Folder', keywords: ['nid', 'contract', 'appointment', 'hr documents'] },
      { id: 'hr_self_service', titleEn: 'Self Service', titleBn: 'সেল্ফ সার্ভিস', iconName: 'UserRound', keywords: ['my profile', 'salary slip', 'holidays', 'notices'] },
      { id: 'staff_activity_logs', titleEn: 'Activity', titleBn: 'অ্যাক্টিভিটি', iconName: 'History', keywords: ['logs', 'actions', 'audit'] },
      { id: 'hr_reports', titleEn: 'Reports', titleBn: 'রিপোর্টস', iconName: 'ChartColumn', keywords: ['hr reports', 'turnover', 'attendance report'] },
    ],
  },
  {
    id: 'integrations',
    order: 12,
    titleEn: 'API & Integrations',
    titleBn: 'এপিআই ও ইন্টিগ্রেশন',
    iconName: 'Plug',
    colorClass: 'text-cyan-600',
    pages: [
      { id: 'integration_management', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['integrations', 'overview', 'dashboard'] },
      { id: 'integration_connections', titleEn: 'Connections', titleBn: 'কানেকশনস', iconName: 'Plug', keywords: ['connections', 'courier', 'payment', 'sms', 'whatsapp', 'email', 'ga4', 'meta'] },
      { id: 'api_key_management', titleEn: 'API Tokens', titleBn: 'এপিআই টোকেন', iconName: 'KeyRound', keywords: ['tokens', 'keys', 'bearer'] },
      { id: 'api_configuration', titleEn: 'Endpoints', titleBn: 'এন্ডপয়েন্টস', iconName: 'Terminal', keywords: ['rest', 'endpoints', 'tester'] },
      { id: 'webhooks', titleEn: 'Webhooks', titleBn: 'ওয়েবহুকস', iconName: 'Webhook', keywords: ['webhooks', 'triggers'] },
      { id: 'api_request_logs', titleEn: 'Request Logs', titleBn: 'রিকোয়েস্ট লগ', iconName: 'FileText', keywords: ['requests', 'traffic', 'logs'] },
      { id: 'api_error_logs', titleEn: 'Error Logs', titleBn: 'এরর লগ', iconName: 'AlertCircle', keywords: ['errors', 'failures', 'logs'] },
      { id: 'integration_sync_logs', titleEn: 'Sync Logs', titleBn: 'সিঙ্ক লগ', iconName: 'RefreshCw', keywords: ['sync', 'history', 'retry'] },
      { id: 'api_docs', titleEn: 'API Docs', titleBn: 'এপিআই ডক্স', iconName: 'BookOpen', keywords: ['docs', 'documentation', 'developer', 'guide'] },
    ],
  },
  {
    id: 'settings',
    order: 13,
    titleEn: 'Settings',
    titleBn: 'সেটিংস',
    iconName: 'Settings',
    colorClass: 'text-slate-700',
    pages: [
      { id: 'general_settings', titleEn: 'General', titleBn: 'জেনারেল', iconName: 'Settings', keywords: ['store', 'theme', 'general', 'overview'] },
      { id: 'settings_website', titleEn: 'Website', titleBn: 'ওয়েবসাইট', iconName: 'Globe', keywords: ['storefront', 'wishlist', 'checkout'] },
      { id: 'order_settings', titleEn: 'Orders', titleBn: 'অর্ডার', iconName: 'ShoppingCart', keywords: ['exchange_policy', 'status', 'sources', 'prefix'] },
      { id: 'delivery_settings', titleEn: 'Delivery', titleBn: 'ডেলিভারি', iconName: 'Truck', keywords: ['charges', 'dhaka', 'zones', 'free delivery'] },
      { id: 'payment_settings', titleEn: 'Payments', titleBn: 'পেমেন্ট', iconName: 'CreditCard', keywords: ['bkash', 'nagad', 'cod', 'tax', 'vat'] },
      { id: 'business_profile', titleEn: 'Business', titleBn: 'বিজনেস', iconName: 'Building2', keywords: ['branches', 'documents', 'tin', 'bin', 'legal'] },
      { id: 'invoice_print_settings', titleEn: 'Invoice', titleBn: 'ইনভয়েস', iconName: 'Printer', keywords: ['sticker80mm', '58mm', 'a4', 'print'] },
      { id: 'notification_settings', titleEn: 'Notifications', titleBn: 'নোটিফিকেশন', iconName: 'Bell', keywords: ['alerts', 'sms', 'whatsapp', 'sound'] },
      { id: 'backup_recovery', titleEn: 'Backup', titleBn: 'ব্যাকআপ', iconName: 'Database', keywords: ['backup', 'csv', 'excel', 'json', 'export'] },
      { id: 'system_health', titleEn: 'System', titleBn: 'সিস্টেম', iconName: 'Cpu', keywords: ['diagnostics', 'database', 'health', 'logs'] },
      { id: 'authentication_security', titleEn: 'Security', titleBn: 'সিকিউরিটি', iconName: 'ShieldCheck', keywords: ['password', '2fa', 'session', 'audit'] },
      { id: 'language_region_settings', titleEn: 'Language & Region', titleBn: 'ভাষা ও অঞ্চল', iconName: 'Languages', keywords: ['language', 'timezone', 'currency', 'locale', 'bangla', 'english'] },
      { id: 'maintenance_settings', titleEn: 'Maintenance', titleBn: 'মেইনটেন্যান্স', iconName: 'Wrench', keywords: ['maintenance', 'cache', 'queue', 'health', 'scheduler'] },
    ],
  },
];

export function getBreadcrumbMeta(pageId: string, lang: 'en' | 'bn' = 'en'): {
  hubTitle: string;
  pageTitle: string;
  hubId: MainMenuId;
  groupTitle?: string;
  groupRouteId?: string;
} {
  const canonical = resolveCanonicalPageId(pageId);
  const websiteGroupMatch = WEBSITE_GROUPS.find((g) => g.groupRouteId === canonical || g.groupRouteId === pageId);
  if (websiteGroupMatch) {
    return {
      hubId: 'website',
      hubTitle: lang === 'bn' ? 'ওয়েবসাইট' : 'Website',
      pageTitle: lang === 'bn' ? websiteGroupMatch.titleBn : websiteGroupMatch.titleEn,
    };
  }

  for (const hub of MAIN_MENUS) {
    const found = hub.pages.find((p) => p.id === canonical || p.id === pageId);
    if (found) {
      const websiteGroup =
        hub.id === 'website' ? getWebsiteGroupForPage(found.id) : undefined;
      const collapsibleGroup =
        hub.id !== 'website' && found.groupEn
          ? lang === 'bn'
            ? found.groupBn || found.groupEn
            : found.groupEn
          : undefined;
      return {
        hubId: hub.id,
        hubTitle: lang === 'bn' ? hub.titleBn : hub.titleEn,
        pageTitle: lang === 'bn' ? found.titleBn : found.titleEn,
        groupTitle:
          websiteGroup && websiteGroup.groupId === 'website_editor'
            ? lang === 'bn'
              ? websiteGroup.titleBn
              : websiteGroup.titleEn
            : collapsibleGroup,
        groupRouteId:
          websiteGroup && websiteGroup.groupId === 'website_editor'
            ? websiteGroup.groupRouteId
            : undefined,
      };
    }
  }

  // Deep-link / standalone sub-views inside Dashboard
  if (canonical === 'business_analytics' || pageId === 'business_analytics' || pageId === 'sales_analytics') {
    return {
      hubId: 'overview',
      hubTitle: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard',
      pageTitle: lang === 'bn' ? 'সেলস অ্যানালিটিক্স' : 'Sales Analytics',
    };
  }
  if (canonical === 'live_activity_summary' || pageId === 'live_activity_summary' || pageId === 'live_activity') {
    return {
      hubId: 'overview',
      hubTitle: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard',
      pageTitle: lang === 'bn' ? 'লাইভ অ্যাক্টিভিটি সামারি' : 'Live Activity Summary',
    };
  }
  if (canonical === 'notification_center' || pageId === 'notification_center') {
    return {
      hubId: 'overview',
      hubTitle: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard',
      pageTitle: lang === 'bn' ? 'নোটিফিকেশন সেন্টার' : 'Notification Center',
    };
  }

  // Hidden / deep-link Website items (Subscribers, Notifications, Payment & Delivery)
  const webHidden = WEBSITE_MENU_PAGES.find((p) => p.id === canonical || p.id === pageId);
  if (webHidden) {
    return {
      hubId: 'website',
      hubTitle: lang === 'bn' ? 'ওয়েবসাইট' : 'Website',
      pageTitle: lang === 'bn' ? webHidden.titleBn : webHidden.titleEn,
    };
  }

  // Dress & Skincare Division deep-links
  const dressMatch = DRESS_MENU_PAGES.find((p) => p.id === canonical || p.id === pageId);
  if (dressMatch) {
    return {
      hubId: 'products',
      hubTitle: lang === 'bn' ? 'পণ্য ও ইনভেন্টরি' : 'Products & Inventory',
      pageTitle: lang === 'bn' ? dressMatch.titleBn : dressMatch.titleEn,
    };
  }
  const skincareMatch = SKINCARE_MENU_PAGES.find((p) => p.id === canonical || p.id === pageId);
  if (skincareMatch) {
    return {
      hubId: 'products',
      hubTitle: lang === 'bn' ? 'পণ্য ও ইনভেন্টরি' : 'Products & Inventory',
      pageTitle: lang === 'bn' ? skincareMatch.titleBn : skincareMatch.titleEn,
    };
  }

  // Beauty Parlour deep-links
  const beautyMatch = BEAUTY_PARLOUR_MENU_PAGES.find((p) => p.id === canonical || p.id === pageId);
  if (beautyMatch) {
    return {
      hubId: 'overview',
      hubTitle: lang === 'bn' ? 'বিউটি পার্লার' : 'Beauty Parlour',
      pageTitle: lang === 'bn' ? beautyMatch.titleBn : beautyMatch.titleEn,
    };
  }

  // Hidden Products & Orders deep links (e.g. size_guide_management, return_requests, product_catalogue)
  if (canonical === 'product_catalogue' || pageId === 'product_catalogue') {
    return {
      hubId: 'products',
      hubTitle: lang === 'bn' ? 'পণ্য ও ইনভেন্টরি' : 'Products & Inventory',
      pageTitle: lang === 'bn' ? 'সকল পণ্য তালিকা' : 'Product Catalogue',
    };
  }
  if (canonical === 'size_guide_management' || pageId === 'size_guide_management') {
    return {
      hubId: 'products',
      hubTitle: lang === 'bn' ? 'পণ্য ও ইনভেন্টরি' : 'Products & Inventory',
      pageTitle: lang === 'bn' ? 'সাইজ গাইড' : 'Size Guides',
    };
  }
  if (canonical === 'return_requests' || pageId === 'return_requests') {
    return {
      hubId: 'orders',
      hubTitle: lang === 'bn' ? 'অর্ডারসমূহ' : 'Orders',
      pageTitle: lang === 'bn' ? 'রিটার্ন রিকোয়েস্ট' : 'Return Requests',
    };
  }

  // Courier & Delivery embedded sub-tabs
  if (canonical === 'courier_tracking' || pageId === 'courier_tracking' || pageId === 'parcel_tracking') {
    return {
      hubId: 'delivery',
      hubTitle: lang === 'bn' ? 'কুরিয়ার ও ডেলিভারি' : 'Courier & Delivery',
      groupTitle: lang === 'bn' ? 'শিপমেন্টস' : 'Shipments',
      pageTitle: lang === 'bn' ? 'ট্র্যাকিং' : 'Tracking',
    };
  }
  if (canonical === 'personal_delivery' || pageId === 'personal_delivery') {
    return {
      hubId: 'delivery',
      hubTitle: lang === 'bn' ? 'কুরিয়ার ও ডেলিভারি' : 'Courier & Delivery',
      groupTitle: lang === 'bn' ? 'কুরিয়ারসমূহ' : 'Couriers',
      pageTitle: lang === 'bn' ? 'পার্সোনাল ডেলিভারি' : 'Personal Delivery',
    };
  }
  if (canonical === 'courier_api_logs' || pageId === 'courier_api_logs') {
    return {
      hubId: 'delivery',
      hubTitle: lang === 'bn' ? 'কুরিয়ার ও ডেলিভারি' : 'Courier & Delivery',
      groupTitle: lang === 'bn' ? 'কুরিয়ারসমূহ' : 'Couriers',
      pageTitle: lang === 'bn' ? 'এপিআই লগস' : 'API Logs',
    };
  }
  if (canonical === 'courier_cod' || pageId === 'courier_cod' || pageId === 'codSettlement' || pageId === 'cod_management') {
    return {
      hubId: 'delivery',
      hubTitle: lang === 'bn' ? 'কুরিয়ার ও ডেলিভারি' : 'Courier & Delivery',
      groupTitle: lang === 'bn' ? 'রিটার্ন ও COD' : 'Returns & COD',
      pageTitle: lang === 'bn' ? 'COD সেটেলমেন্ট' : 'COD Settlements',
    };
  }

  return {
    hubId: 'overview',
    hubTitle: lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard',
    pageTitle: pageId.replace(/[_.-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
  };
}
