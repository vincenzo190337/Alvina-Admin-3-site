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
} from './websiteNavigation.ts';
import {
  PRODUCTS_INVENTORY_MENU_PAGES,
  PRODUCTS_INVENTORY_STABLE_ALIASES,
} from './productsInventoryNavigation.ts';
import {
  COURIER_DELIVERY_MENU_PAGES,
  COURIER_DELIVERY_STABLE_ALIASES,
} from './courierDeliveryNavigation.ts';
import {
  BEAUTY_PARLOUR_MENU_PAGES,
  BEAUTY_PARLOUR_ROUTE_ALIASES,
} from './beautyParlourNavigation.ts';
import {
  DRESS_MENU_PAGES,
  SKINCARE_MENU_PAGES,
  DRESS_SKINCARE_ROUTE_ALIASES,
} from './divisionNavigation.ts';
import { CUSTOM_DRESS_ROUTE_ALIASES } from './customDressNavigation.ts';
import {
  SHEET_MANAGEMENT_PAGES,
  SHEET_MANAGEMENT_ROUTE_ALIASES,
} from './sheetManagementNavigation.ts';

export type MainMenuId =
  | 'overview'
  | 'orders'
  | 'website'
  | 'landing-pages'
  | 'sales-pos'
  | 'products'
  | 'purchase'
  | 'delivery'
  | 'customers'
  | 'reports'
  | 'payments'
  | 'hr-staff'
  | 'integrations'
  | 'settings'
  | 'beauty-parlour';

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
  // Orders (Sheet Management, AI Order, legacy Custom Dress aliases)
  ...CUSTOM_DRESS_ROUTE_ALIASES,
  ...SHEET_MANAGEMENT_ROUTE_ALIASES,
  'orders.automation': 'ai_order',
  order_automation: 'ai_order',
  ai_orders: 'ai_order',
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
  add_customer: 'all_customers',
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
  // Landing Pages (strict 4 flat submenus; deep-links highlight canonical submenu)
  landings: 'all_landing_pages',
  'landing_pages.overview': 'landing_overview',
  'landing_pages.all': 'all_landing_pages',
  'landing_pages.create': 'all_landing_pages',
  'landing_pages.import': 'all_landing_pages',
  'landing_pages.templates': 'all_landing_pages',
  'landing_pages.builder': 'all_landing_pages',
  create_landing_page: 'all_landing_pages',
  import_landing_page: 'all_landing_pages',
  landing_templates: 'all_landing_pages',
  visual_builder: 'all_landing_pages',
  landing_forms: 'landing_forms_leads',
  landing_leads: 'landing_forms_leads',
  'landing_pages.forms': 'landing_forms_leads',
  'landing_pages.leads': 'landing_forms_leads',
  'landing_pages.analytics': 'landing_analytics',
  landing_settings: 'all_landing_pages',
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
  // Payments & Finance (strict 8 flat submenus; legacy routes resolve to canonical submenu)
  reports: 'financial_dashboard',
  accounting: 'financial_dashboard',
  reportsAccounting: 'financial_dashboard',
  payments_overview: 'financial_dashboard',
  receipts: 'transactions',
  payment_methods: 'payment_verification',
  reconciliation: 'payment_verification',
  failed_payments: 'payment_verification',
  disputes_chargebacks: 'payment_verification',
  customer_vendor_dues: 'payment_verification',
  supplier_payments: 'payment_verification',
  payables: 'payment_verification',
  cod_settlements_pay: 'payment_verification',
  receivables: 'payment_verification',
  refunds: 'payment_verification',
  courier_cod_settlement: 'payment_verification',
  advance_payments: 'payment_verification',
  expenses: 'income_entries',
  expense_entries: 'income_entries',
  expense_categories: 'income_entries',
  cash_management: 'accounts_cashbook',
  bank_settlement_accounts: 'accounts_cashbook',
  payouts_transfers: 'accounts_cashbook',
  financial_ledger: 'financial_audit_logs',
  accounting_ledger: 'financial_audit_logs',
  chart_of_accounts: 'financial_audit_logs',
  coa: 'financial_audit_logs',
  journal_entries: 'financial_audit_logs',
  journal: 'financial_audit_logs',
  tax: 'tax_management',
  vat: 'tax_management',
  finance_budget: 'tax_management',
  budget: 'tax_management',
  financial_reports: 'profit_loss',
  accounting_reports: 'profit_loss',
  // HR & Staff
  staff: 'staff_directory',
  add_staff: 'staff_directory',
  hr_overview: 'hr_dashboard',
  approvals: 'hr_dashboard',
  internal_approvals: 'hr_dashboard',
  operational_tasks: 'hr_dashboard',
  roles_permissions: 'roles_matrix',
  my_attendance: 'attendance',
  leave_management: 'attendance',
  shift_management: 'attendance',
  recruitment: 'hr_recruitment',
  hr_onboarding: 'hr_recruitment',
  onboarding: 'hr_recruitment',
  hr_offboarding: 'hr_recruitment',
  offboarding: 'hr_recruitment',
  hr_training: 'staff_performance',
  training: 'staff_performance',
  employee_documents: 'hr_documents',
  self_service: 'hr_self_service',
  // Reports
  report_sales_orders: 'report_sales',
  report_website_vs_manual: 'report_sales',
  report_showroom_sales: 'report_sales',
  report_return_exchange: 'report_sales',
  report_profit_loss: 'report_finance',
  report_expense: 'report_finance',
  report_product_performance: 'report_products_inventory',
  report_inventory_valuation: 'report_products_inventory',
  report_customer_vip: 'report_customers_growth',
  report_referrals: 'report_customers_growth',
  report_marketing_roi: 'report_customers_growth',
  report_landing_conversion: 'report_customers_growth',
  report_courier_performance: 'report_operations',
  report_cod_collection: 'report_operations',
  report_staff_performance: 'report_operations',
  // Purchase Module aliases
  purchase: 'purchase_orders',
  'purchase.orders': 'purchase_orders',
  'purchase.receiving': 'goods_received',
  'purchase.list': 'purchase_list',
  'purchase.suppliers': 'suppliers',
  // Integrations & Settings
  integrations: 'integration_management',
  integrations_overview: 'integration_management',
  settings: 'general_settings',
  returns: 'return_requests',
  payment_methods_gateways: 'payment_settings',
  payment_gateways: 'payment_settings',
  tax_settings: 'payment_settings',
  supabase: 'system_health',
  database_storage: 'system_health',
  developer_documentation: 'api_docs',
  integration_connections: 'integration_connections',
  connections: 'integration_connections',
  website_connect: 'website_connect',
  store_sync: 'store_sync',
  tracking_analytics: 'tracking_analytics',
  order_security: 'order_security',
  api_management: 'api_management',
  api_key_management: 'api_management',
  api_tokens: 'api_management',
  api_configuration: 'api_management',
  endpoints: 'api_management',
  api_request_logs: 'api_management',
  request_logs: 'api_management',
  api_error_logs: 'api_management',
  error_logs: 'api_management',
  integration_sync_logs: 'store_sync',
  sync_logs: 'store_sync',
  social_login: 'authentication_security',
  security_settings: 'authentication_security',
  login_security: 'authentication_security',
  webhooks: 'api_management',
  apiWebhooks: 'api_management',
  theme: 'general_settings',
  general: 'general_settings',
  website_settings: 'settings_website',
  invoice_print_settings: 'business_profile',
  invoice_settings: 'business_profile',
  print_settings: 'business_profile',
  business_invoice_settings: 'business_profile',
  backup: 'backup_recovery',
  data_export: 'backup_recovery',
  restore_danger_zone: 'backup_recovery',
  language_region_settings: 'system_health',
  language_localization: 'system_health',
  language_region: 'system_health',
  maintenance_settings: 'system_health',
  maintenance: 'system_health',
  maintenance_mode: 'system_health',
  cache_settings: 'system_health',
  system_logs: 'system_health',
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
      { id: 'ai_order', titleEn: 'AI Order', titleBn: 'এআই অর্ডার', iconName: 'Sparkles', keywords: ['ai order', 'paste', 'extract', 'auto billing', 'automation'] },
      { id: 'sheet_management', titleEn: 'Sheet Management', titleBn: 'শিট ম্যানেজমেন্ট', iconName: 'FileSpreadsheet', keywords: ['google sheets', 'sheet management', 'order book', 'karigor', 'tailor', 'sync', 'workspace'] },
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
    id: 'landing-pages',
    order: 4,
    titleEn: 'Landing Pages',
    titleBn: 'ল্যান্ডিং পেজ',
    iconName: 'LayoutTemplate',
    colorClass: 'text-[#A085AB]',
    pages: [
      { id: 'landing_overview', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['landing', 'overview', 'stats', 'top pages', 'conversions'] },
      { id: 'all_landing_pages', titleEn: 'Landing Pages', titleBn: 'ল্যান্ডিং পেজসমূহ', iconName: 'LayoutTemplate', keywords: ['pages', 'templates', 'builder', 'code importer', 'campaign', 'offer'] },
      { id: 'landing_forms_leads', titleEn: 'Forms & Leads', titleBn: 'ফর্ম ও লিডস', iconName: 'FileText', keywords: ['forms', 'leads', 'submissions', 'crm', 'lead generation'] },
      { id: 'landing_analytics', titleEn: 'Analytics & Reports', titleBn: 'অ্যানালিটিক্স ও রিপোর্ট', iconName: 'BarChart3', keywords: ['analytics', 'reports', 'utm', 'ab testing', 'conversions'] },
    ],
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
    id: 'beauty-parlour',
    order: 6,
    titleEn: 'Beauty Parlour',
    titleBn: 'বিউটি পার্লার',
    iconName: 'Sparkles',
    colorClass: 'text-pink-600',
    pages: BEAUTY_PARLOUR_MENU_PAGES,
  },
  {
    id: 'purchase',
    order: 7,
    titleEn: 'Purchase',
    titleBn: 'পারচেজ',
    iconName: 'ClipboardList',
    colorClass: 'text-amber-600',
    pages: [
      { id: 'purchase_orders', titleEn: 'New Purchase', titleBn: 'নতুন পারচেজ', iconName: 'ClipboardList', keywords: ['po', 'purchase', 'new purchase', 'create'] },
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
      { id: 'all_customers', titleEn: 'Customers', titleBn: 'কাস্টমার', iconName: 'Users', keywords: ['all customers', 'customer list', 'add customer', 'directory', 'phone', 'unified'] },
      { id: 'customer_360', titleEn: 'Customer 360', titleBn: 'কাস্টমার ৩৬০', iconName: 'UserCheck', keywords: ['360', 'profile', 'orders', 'payments', 'returns', 'reviews', 'notes', 'activity'] },
      { id: 'purchase_history', titleEn: 'Purchase History', titleBn: 'ক্রয় ইতিহাস', iconName: 'ShoppingBag', keywords: ['orders', 'history', 'purchases', 'product history', 'category history'] },
      { id: 'customer_segments', titleEn: 'Segments', titleBn: 'সেগমেন্ট', iconName: 'PieChart', keywords: ['segments', 'cohorts', 'new', 'regular', 'vip', 'inactive'] },
      { id: 'customer_groups', titleEn: 'Groups', titleBn: 'গ্রুপ', iconName: 'FolderKanban', keywords: ['groups', 'vip', 'wholesale', 'facebook'] },
      { id: 'customer_reviews', titleEn: 'Reviews', titleBn: 'রিভিউ', iconName: 'MessageSquare', keywords: ['reviews', 'rating', 'moderation', 'pending', 'approved', 'rejected'] },
      { id: 'customer_notes', titleEn: 'Notes', titleBn: 'নোটস', iconName: 'StickyNote', keywords: ['notes', 'followup', 'pinned', 'feedback'] },
      { id: 'referral_management', titleEn: 'Referrals', titleBn: 'রেফারেল', iconName: 'GitBranch', keywords: ['referral', 'codes', 'rewards'] },
      { id: 'customer_discounts', titleEn: 'Discounts', titleBn: 'ডিসকাউন্ট', iconName: 'Percent', keywords: ['discount', 'coupon', 'offer', 'usage'] },
      { id: 'fraud_checker', titleEn: 'Fraud Check', titleBn: 'ফ্রড চেক', iconName: 'ShieldAlert', keywords: ['fraud', 'risk', 'alerts', 'queue', 'rules'] },
      { id: 'customer_import', titleEn: 'Import', titleBn: 'ইমপোর্ট', iconName: 'Upload', keywords: ['import', 'csv', 'excel', 'xlsx', 'history'] },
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
      { id: 'reports_overview', titleEn: 'Business Overview', titleBn: 'বিজনেস ওভারভিউ', iconName: 'ChartNoAxesCombined', keywords: ['executive', 'summary', 'business overview', 'dress', 'skincare', 'beauty'] },
      { id: 'report_sales', titleEn: 'Sales & Orders', titleBn: 'সেলস ও অর্ডার', iconName: 'TrendingUp', keywords: ['sales', 'orders', 'pos', 'coupon', 'discount', 'return', 'exchange'] },
      { id: 'report_finance', titleEn: 'Finance', titleBn: 'ফাইন্যান্স', iconName: 'Wallet', keywords: ['finance', 'profit', 'loss', 'pnl', 'expense', 'cod', 'settlement', 'income'] },
      { id: 'report_products_inventory', titleEn: 'Products & Inventory', titleBn: 'পণ্য ও ইনভেন্টরি', iconName: 'Package', keywords: ['products', 'inventory', 'stock', 'valuation', 'movement'] },
      { id: 'report_customers_growth', titleEn: 'Customers & Growth', titleBn: 'কাস্টমার ও গ্রোথ', iconName: 'Users', keywords: ['customers', 'clv', 'reviews', 'referrals', 'marketing', 'landing page'] },
      { id: 'report_operations', titleEn: 'Operations', titleBn: 'অপারেশনস', iconName: 'Truck', keywords: ['courier', 'delivery time', 'staff performance', 'attendance'] },
      { id: 'report_beauty_parlour', titleEn: 'Beauty Parlour', titleBn: 'বিউটি পার্লার', iconName: 'Sparkles', keywords: ['beauty', 'parlour', 'bookings', 'appointments', 'services', 'specialists'] },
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
      { id: 'financial_dashboard', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['finance', 'cashflow', 'overview', 'dashboard', 'pnl'] },
      { id: 'transactions', titleEn: 'Transactions', titleBn: 'লেনদেন', iconName: 'ArrowLeftRight', keywords: ['payments', 'trx', 'transactions', 'receipts'] },
      { id: 'payment_verification', titleEn: 'Payments & Reconciliation', titleBn: 'পেমেন্ট ও রিকনসিলিয়েশন', iconName: 'CreditCard', keywords: ['methods', 'reconcile', 'payables', 'receivables', 'refunds', 'cod settlement', 'advance'] },
      { id: 'income_entries', titleEn: 'Income & Expenses', titleBn: 'আয় ও ব্যয়', iconName: 'TrendingUp', keywords: ['income', 'expenses', 'categories', 'approval'] },
      { id: 'accounts_cashbook', titleEn: 'Cash & Banking', titleBn: 'ক্যাশ ও ব্যাংকিং', iconName: 'Landmark', keywords: ['cash', 'accounts', 'bank', 'bkash', 'nagad', 'transfer'] },
      { id: 'financial_audit_logs', titleEn: 'Accounting', titleBn: 'অ্যাকাউন্টিং', iconName: 'BookOpen', keywords: ['ledger', 'chart of accounts', 'journal entries', 'coa', 'double entry'] },
      { id: 'tax_management', titleEn: 'Tax & Budget', titleBn: 'ট্যাক্স ও বাজেট', iconName: 'ReceiptText', keywords: ['tax', 'vat', 'budget', 'challan', 'bin'] },
      { id: 'profit_loss', titleEn: 'Reports', titleBn: 'রিপোর্টস', iconName: 'FileChartColumn', keywords: ['pnl', 'profit_loss', 'balance sheet', 'trial balance', 'financial reports', 'activity log'] },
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
      { id: 'hr_dashboard', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['hr', 'overview', 'dashboard', 'tasks', 'approvals', 'birthdays'] },
      { id: 'staff_directory', titleEn: 'Staff', titleBn: 'স্টাফ', iconName: 'Users', keywords: ['employees', 'staff', 'staff list', 'add staff', 'profile', 'directory'] },
      { id: 'hr_recruitment', titleEn: 'Recruitment', titleBn: 'রিক্রুটমেন্ট', iconName: 'UserSearch', keywords: ['vacancies', 'candidates', 'interview', 'hiring', 'onboarding', 'offboarding'] },
      { id: 'roles_matrix', titleEn: 'Access Control', titleBn: 'অ্যাক্সেস কন্ট্রোল', iconName: 'Shield', keywords: ['roles', 'permissions', 'rbac', 'matrix', 'access control'] },
      { id: 'attendance', titleEn: 'Attendance & Leave', titleBn: 'উপস্থিতি ও ছুটি', iconName: 'CalendarCheck', keywords: ['checkin', 'shift', 'attendance', 'leave', 'vacation', 'roster'] },
      { id: 'payroll', titleEn: 'Payroll', titleBn: 'পে-রোল', iconName: 'Wallet', keywords: ['salary', 'payroll', 'payslip', 'bonus', 'deduction'] },
      { id: 'staff_performance', titleEn: 'Performance & Training', titleBn: 'পারফরম্যান্স ও ট্রেইনিং', iconName: 'Target', keywords: ['kpi', 'performance', 'evaluation', 'training', 'assessment', 'skills'] },
      { id: 'hr_documents', titleEn: 'Documents', titleBn: 'ডকুমেন্টস', iconName: 'Folder', keywords: ['nid', 'contract', 'appointment', 'hr documents', 'expiry'] },
      { id: 'hr_self_service', titleEn: 'Self Service', titleBn: 'সেল্ফ সার্ভিস', iconName: 'UserRound', keywords: ['my profile', 'salary slip', 'holidays', 'notices', 'ess'] },
      { id: 'staff_activity_logs', titleEn: 'Activity', titleBn: 'অ্যাক্টিভিটি', iconName: 'History', keywords: ['logs', 'actions', 'audit', 'activity'] },
      { id: 'hr_reports', titleEn: 'Reports', titleBn: 'রিপোর্টস', iconName: 'ChartColumn', keywords: ['hr reports', 'turnover', 'attendance report', 'payroll report'] },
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
      { id: 'integration_management', titleEn: 'Overview', titleBn: 'ওভারভিউ', iconName: 'LayoutDashboard', keywords: ['integrations', 'overview', 'dashboard', 'health', 'diagnostics'] },
      { id: 'integration_connections', titleEn: 'Connections', titleBn: 'কানেকশনস', iconName: 'Plug', keywords: ['connections', 'fraud', 'sms', 'courier', 'payment', 'meta', 'google', 'tiktok', 'whatsapp', 'email', 'custom'] },
      { id: 'website_connect', titleEn: 'Website Connect', titleBn: 'ওয়েবসাইট কানেক্ট', iconName: 'Globe', keywords: ['website', 'connect', 'dress', 'skincare', 'beauty parlour', 'diagnostics', 'security'] },
      { id: 'store_sync', titleEn: 'Store Sync', titleBn: 'স্টোর সিঙ্ক', iconName: 'RefreshCw', keywords: ['sync', 'products', 'stock', 'orders', 'customers', 'beauty bookings', 'history', 'retry'] },
      { id: 'tracking_analytics', titleEn: 'Tracking & Analytics', titleBn: 'ট্র্যাকিং ও অ্যানালিটিক্স', iconName: 'ChartNoAxesCombined', keywords: ['tracking', 'pixel', 'capi', 'tiktok', 'ga4', 'gtm', 'deduplication', 'purchase'] },
      { id: 'order_security', titleEn: 'Order Security', titleBn: 'অর্ডার সিকিউরিটি', iconName: 'ShieldCheck', keywords: ['fraud', 'shield', 'duplicate', 'otp', 'risk', 'block', 'review queue'] },
      { id: 'api_management', titleEn: 'API Management', titleBn: 'এপিআই ম্যানেজমেন্ট', iconName: 'KeyRound', keywords: ['tokens', 'keys', 'endpoints', 'webhooks', 'callbacks', 'rate limits', 'ip', 'logs'] },
      { id: 'api_docs', titleEn: 'API Docs', titleBn: 'এপিআই ডক্স', iconName: 'BookOpen', keywords: ['docs', 'documentation', 'developer', 'guide', 'diagnostics', 'examples'] },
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
      { id: 'general_settings', titleEn: 'General Settings', titleBn: 'জেনারেল সেটিংস', iconName: 'Settings', keywords: ['store', 'theme', 'general', 'preferences', 'date', 'currency'] },
      { id: 'settings_website', titleEn: 'Website Settings', titleBn: 'ওয়েবসাইট সেটিংস', iconName: 'Globe', keywords: ['storefront', 'branding', 'sections', 'seo', 'contact', 'wishlist', 'checkout', 'otp'] },
      { id: 'order_settings', titleEn: 'Order Settings', titleBn: 'অর্ডার সেটিংস', iconName: 'ShoppingCart', keywords: ['exchange_policy', 'status', 'order id', 'confirmation', 'cancellation', 'cod', 'rules'] },
      { id: 'delivery_settings', titleEn: 'Delivery Settings', titleBn: 'ডেলিভারি সেটিংস', iconName: 'Truck', keywords: ['charges', 'dhaka', 'areas', 'zones', 'free delivery', 'personal delivery', 'courier'] },
      { id: 'payment_settings', titleEn: 'Payment & Tax Settings', titleBn: 'পেমেন্ট ও ট্যাক্স সেটিংস', iconName: 'CreditCard', keywords: ['bkash', 'nagad', 'rocket', 'cod', 'tax', 'vat', 'advance', 'refund'] },
      { id: 'business_profile', titleEn: 'Business & Invoice Settings', titleBn: 'বিজনেস ও ইনভয়েস সেটিংস', iconName: 'Building2', keywords: ['branches', 'documents', 'tin', 'bin', 'legal', 'invoice', 'print', '80mm', 'stamp'] },
      { id: 'notification_settings', titleEn: 'Notification Settings', titleBn: 'নোটিফিকেশন সেটিংস', iconName: 'Bell', keywords: ['alerts', 'sms', 'whatsapp', 'sound', 'templates', 'quiet hours'] },
      { id: 'backup_recovery', titleEn: 'Backup & Recovery', titleBn: 'ব্যাকআপ ও রিকভারি', iconName: 'Database', keywords: ['backup', 'csv', 'excel', 'json', 'export', 'restore', 'retention', 'danger zone'] },
      { id: 'authentication_security', titleEn: 'Security Settings', titleBn: 'সিকিউরিটি সেটিংস', iconName: 'ShieldCheck', keywords: ['password', '2fa', 'session', 'audit', 'login', 'ip', 'privacy', 'credentials'] },
      { id: 'system_health', titleEn: 'System & Maintenance', titleBn: 'সিস্টেম ও মেইনটেন্যান্স', iconName: 'Cpu', keywords: ['diagnostics', 'database', 'health', 'logs', 'language', 'region', 'cache', 'maintenance'] },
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

  // Beauty Parlour 10 Submenus
  const beautyMatch = BEAUTY_PARLOUR_MENU_PAGES.find((p) => p.id === canonical || p.id === pageId);
  if (beautyMatch) {
    return {
      hubId: 'beauty-parlour',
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
  // Sheet Management 11 internal flat pages
  const sheetMatch = SHEET_MANAGEMENT_PAGES.find((p) => p.id === canonical || p.id === pageId);
  if (sheetMatch) {
    return {
      hubId: 'orders',
      hubTitle: lang === 'bn' ? 'অর্ডারসমূহ' : 'Orders',
      groupTitle: lang === 'bn' ? 'শিট ম্যানেজমেন্ট' : 'Sheet Management',
      pageTitle: lang === 'bn' ? sheetMatch.titleBn : sheetMatch.titleEn,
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
