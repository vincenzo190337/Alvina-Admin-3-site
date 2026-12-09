/**
 * ALVINA ERP - RBAC & PERMISSIONS ENGINE (§25)
 * Validates staff role capabilities and per-staff overrides across all 15 ERP modules,
 * Orders, Delivered locks, Preorders, Products, Stock, Customers, Payments, HR, and Settings.
 */

import { resolveCanonicalPageId } from '../../app/navigation.ts';

export type UserRole =
  | 'Founder'
  | 'Super Admin'
  | 'Admin'
  | 'Manager'
  | 'HR Manager'
  | 'Accountant'
  | 'Sales Manager'
  | 'Inventory Manager'
  | 'Order Manager'
  | 'Courier Operator'
  | 'Marketing Manager'
  | 'POS Cashier'
  | 'Support Agent'
  | 'Support Staff'
  | 'Custom Role';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'export' | 'manage_settings';

export type GranularPermission =
  | 'view_website'
  | 'edit_homepage'
  | 'manage_website_pages'
  | 'publish_website'
  | 'manage_landing_pages'
  | 'create_landing_pages'
  | 'edit_landing_pages'
  | 'publish_landing_pages'
  | 'manage_templates'
  | 'landing_pages.view'
  | 'landing_pages.create'
  | 'landing_pages.edit'
  | 'landing_pages.delete'
  | 'landing_pages.publish'
  | 'landing_pages.archive'
  | 'landing_pages.import'
  | 'landing_pages.templates.manage'
  | 'landing_pages.builder.use'
  | 'landing_pages.analytics.view'
  | 'landing_pages.ab_testing.manage'
  | 'landing_pages.campaigns.manage'
  | 'landing_pages.seo.manage'
  | 'landing_pages.forms.manage'
  | 'upload_media'
  | 'delete_media'
  | 'manage_seo'
  | 'edit_product_page_design'
  | 'manage_navigation'
  | 'restore_previous_versions'
  | 'custom_code_access'
  | 'exchange.view'
  | 'exchange.create'
  | 'exchange.assign_receiving_staff'
  | 'exchange.receive_original_product'
  | 'exchange.accept_received_product'
  | 'exchange.inspect_returned_product'
  | 'exchange.approve_stock_reentry'
  | 'exchange.manage_status'
  | 'exchange.manage_policy'
  | 'orders.update_status'
  | 'orders.override_status'
  | 'orders.edit_delivered'
  | 'orders.delete'
  | 'orders.restore'
  | 'orders.permanent_delete'
  | 'orders.approve'
  | 'preorders.create'
  | 'products.manage'
  | 'stock.adjust'
  | 'customers.manage'
  | 'customers.view'
  | 'customers.create'
  | 'customers.edit'
  | 'customers.archive'
  | 'customers.export'
  | 'customers.import'
  | 'customer_groups.manage'
  | 'customer_segments.manage'
  | 'customer_360.view'
  | 'customer_notes.view'
  | 'customer_notes.create'
  | 'customer_notes.edit'
  | 'customer_reviews.manage'
  | 'customer_discounts.manage'
  | 'customer_referrals.manage'
  | 'customer_fraud.view'
  | 'customer_fraud.manage'
  | 'payments.manage'
  | 'staff.manage'
  | 'settings.access'
  | 'cashier.approve_deposit'
  | 'marketing.view'
  | 'marketing.campaigns.manage'
  | 'marketing.coupons.manage'
  | 'marketing.automations.manage'
  | 'marketing.audiences.manage'
  | 'marketing.email.manage'
  | 'marketing.referrals.manage'
  | 'marketing.forms.manage'
  | 'marketing.channels.manage'
  | 'marketing.analytics.view'
  | 'marketing.calendar.manage'
  | 'marketing.reports.export'
  | 'beauty.overview.view'
  | 'beauty.dashboard.view'
  | 'beauty.services.view'
  | 'beauty.services.create'
  | 'beauty.services.edit'
  | 'beauty.services.delete'
  | 'beauty.services.manage'
  | 'beauty.categories.manage'
  | 'beauty.packages.manage'
  | 'beauty.bookings.view'
  | 'beauty.bookings.create'
  | 'beauty.bookings.manage'
  | 'beauty.bookings.confirm'
  | 'beauty.bookings.reject'
  | 'beauty.bookings.reschedule'
  | 'beauty.bookings.cancel'
  | 'beauty.bookings.checkin'
  | 'beauty.bookings.complete'
  | 'beauty.bookings.no_show'
  | 'beauty.bookings.assign_staff'
  | 'beauty.bookings.payment'
  | 'beauty.bookings.refund'
  | 'beauty.calendar.view'
  | 'beauty.calendar.manage_slots'
  | 'beauty.staff.view'
  | 'beauty.staff.manage'
  | 'beauty.artists.manage'
  | 'beauty.customers.view'
  | 'beauty.invoices.create'
  | 'beauty.payments.collect'
  | 'beauty.refunds.process'
  | 'beauty.inventory.manage'
  | 'beauty.stock.adjust'
  | 'beauty.branches.view'
  | 'beauty.branches.manage'
  | 'beauty.reviews.manage'
  | 'beauty.gallery.manage'
  | 'beauty.offers.manage'
  | 'beauty.settings.manage'
  | 'beauty.reports.view'
  | 'beauty.facility_care.manage'
  | 'integrations.view'
  | 'integrations.connections.manage'
  | 'integrations.website.manage'
  | 'integrations.sync.manage'
  | 'integrations.tracking.manage'
  | 'integrations.security.manage'
  | 'integrations.fraud.manage'
  | 'integrations.otp.manage'
  | 'integrations.tokens.manage'
  | 'integrations.keys.manage'
  | 'integrations.webhooks.manage'
  | 'integrations.endpoints.manage'
  | 'integrations.logs.view'
  | 'integrations.errors.view'
  | 'integrations.diagnostics.run'
  | 'integrations.rules.manage'
  | 'integrations.blocklists.manage'
  | 'integrations.reviews.approve'
  | 'settings.general.manage'
  | 'settings.website.manage'
  | 'settings.orders.manage'
  | 'settings.delivery.manage'
  | 'settings.payments.manage'
  | 'settings.business.manage'
  | 'settings.notifications.manage'
  | 'settings.backup.create'
  | 'settings.backup.restore'
  | 'settings.backup.danger_zone'
  | 'settings.security.manage'
  | 'settings.system.manage'
  | 'cdp.orders.view'
  | 'cdp.orders.create'
  | 'cdp.orders.edit'
  | 'cdp.orders.cancel'
  | 'cdp.designs.manage'
  | 'cdp.production.assign_karigor'
  | 'cdp.production.send_work'
  | 'cdp.production.receive_work'
  | 'cdp.karigor.payments.view'
  | 'cdp.karigor.payments.record'
  | 'cdp.tailoring.assign'
  | 'cdp.tailoring.send'
  | 'cdp.tailoring.receive'
  | 'cdp.tailor.payments.view'
  | 'cdp.tailor.payments.record'
  | 'cdp.qc.perform'
  | 'cdp.qc.approve'
  | 'cdp.customer.address.manage'
  | 'cdp.billing.generate'
  | 'cdp.billing.edit_draft'
  | 'cdp.courier.book'
  | 'cdp.costs.view'
  | 'cdp.reports.view'
  | 'cdp.import.run'
  | 'cdp.settings.manage'
  | 'sm.sheets.view'
  | 'sm.sheets.add'
  | 'sm.sheets.edit'
  | 'sm.sheets.delete'
  | 'sm.sheets.import'
  | 'sm.sheets.export'
  | 'sm.sync.manage'
  | 'sm.settings.manage'
  | 'sm.permissions.manage'
  | 'sm.google_accounts.manage'
  | 'ai_order.view'
  | 'ai_order.analyze'
  | 'ai_order.confirm'
  | 'ai_order.billing'
  | 'all_product_analysis.view'
  | 'all_product_analysis.export'
  | 'all_product_analysis.view_cost'
  | 'all_product_analysis.view_profit'
  | 'all_product_analysis.view_location'
  | 'all_product_analysis.view_stock'
  | 'all_product_analysis.manage_product_links'
  | 'all_product_analysis.review_duplicates'
  | 'all_product_analysis.approve_merge'
  | 'all_product_analysis.manage_reconciliation'
  | 'all_product_analysis.manage_stock_count'
  | 'all_product_analysis.view_audit';

export const EXCHANGE_PERMISSION_KEYS = [
  'exchange.view',
  'exchange.create',
  'exchange.assign_receiving_staff',
  'exchange.receive_original_product',
  'exchange.accept_received_product',
  'exchange.inspect_returned_product',
  'exchange.approve_stock_reentry',
  'exchange.manage_status',
  'exchange.manage_policy',
] as const;

export const CRM_PERMISSION_KEYS = [
  'customers.view',
  'customers.create',
  'customers.edit',
  'customers.archive',
  'customers.export',
  'customers.import',
  'customer_groups.manage',
  'customer_segments.manage',
  'customer_360.view',
  'customer_notes.view',
  'customer_notes.create',
  'customer_notes.edit',
  'customer_reviews.manage',
  'customer_discounts.manage',
  'customer_referrals.manage',
  'customer_fraud.view',
  'customer_fraud.manage',
] as const;

export const LANDING_PERMISSION_KEYS = [
  'landing_pages.view',
  'landing_pages.create',
  'landing_pages.edit',
  'landing_pages.delete',
  'landing_pages.publish',
  'landing_pages.archive',
  'landing_pages.import',
  'landing_pages.templates.manage',
  'landing_pages.builder.use',
  'landing_pages.analytics.view',
  'landing_pages.ab_testing.manage',
  'landing_pages.campaigns.manage',
  'landing_pages.seo.manage',
  'landing_pages.forms.manage',
] as const;

export const MARKETING_PERMISSION_KEYS = [
  'marketing.view',
  'marketing.campaigns.manage',
  'marketing.coupons.manage',
  'marketing.automations.manage',
  'marketing.audiences.manage',
  'marketing.email.manage',
  'marketing.referrals.manage',
  'marketing.forms.manage',
  'marketing.channels.manage',
  'marketing.analytics.view',
  'marketing.calendar.manage',
  'marketing.reports.export',
] as const;

export const BEAUTY_PERMISSION_KEYS = [
  'beauty.dashboard.view',
  'beauty.bookings.manage',
  'beauty.bookings.confirm',
  'beauty.bookings.cancel',
  'beauty.services.manage',
  'beauty.artists.manage',
  'beauty.customers.view',
  'beauty.packages.manage',
  'beauty.invoices.create',
  'beauty.payments.collect',
  'beauty.refunds.process',
  'beauty.inventory.manage',
  'beauty.stock.adjust',
  'beauty.reports.view',
  'beauty.gallery.manage',
  'beauty.settings.manage',
  'beauty.facility_care.manage',
  'beauty.overview.view',
  'beauty.services.view',
  'beauty.services.create',
  'beauty.services.edit',
  'beauty.services.delete',
  'beauty.categories.manage',
  'beauty.bookings.view',
  'beauty.bookings.create',
  'beauty.bookings.reject',
  'beauty.bookings.reschedule',
  'beauty.bookings.checkin',
  'beauty.bookings.complete',
  'beauty.bookings.no_show',
  'beauty.bookings.assign_staff',
  'beauty.bookings.payment',
  'beauty.bookings.refund',
  'beauty.calendar.view',
  'beauty.calendar.manage_slots',
  'beauty.staff.view',
  'beauty.staff.manage',
  'beauty.branches.view',
  'beauty.branches.manage',
  'beauty.reviews.manage',
  'beauty.offers.manage',
] as const;

export const INTEGRATION_PERMISSION_KEYS = [
  'integrations.view',
  'integrations.connections.manage',
  'integrations.website.manage',
  'integrations.sync.manage',
  'integrations.tracking.manage',
  'integrations.security.manage',
  'integrations.fraud.manage',
  'integrations.otp.manage',
  'integrations.tokens.manage',
  'integrations.keys.manage',
  'integrations.webhooks.manage',
  'integrations.endpoints.manage',
  'integrations.logs.view',
  'integrations.errors.view',
  'integrations.diagnostics.run',
  'integrations.rules.manage',
  'integrations.blocklists.manage',
  'integrations.reviews.approve',
] as const;

export const SETTINGS_PERMISSION_KEYS = [
  'settings.general.manage',
  'settings.website.manage',
  'settings.orders.manage',
  'settings.delivery.manage',
  'settings.payments.manage',
  'settings.business.manage',
  'settings.notifications.manage',
  'settings.backup.create',
  'settings.backup.restore',
  'settings.backup.danger_zone',
  'settings.security.manage',
  'settings.system.manage',
] as const;

export const CUSTOM_DRESS_PERMISSION_KEYS = [
  'cdp.orders.view',
  'cdp.orders.create',
  'cdp.orders.edit',
  'cdp.orders.cancel',
  'cdp.designs.manage',
  'cdp.production.assign_karigor',
  'cdp.production.send_work',
  'cdp.production.receive_work',
  'cdp.karigor.payments.view',
  'cdp.karigor.payments.record',
  'cdp.tailoring.assign',
  'cdp.tailoring.send',
  'cdp.tailoring.receive',
  'cdp.tailor.payments.view',
  'cdp.tailor.payments.record',
  'cdp.qc.perform',
  'cdp.qc.approve',
  'cdp.customer.address.manage',
  'cdp.billing.generate',
  'cdp.billing.edit_draft',
  'cdp.courier.book',
  'cdp.costs.view',
  'cdp.reports.view',
  'cdp.import.run',
  'cdp.settings.manage',
] as const;

export const PRODUCT_ANALYSIS_PERMISSION_KEYS = [
  'all_product_analysis.view',
  'all_product_analysis.export',
  'all_product_analysis.view_cost',
  'all_product_analysis.view_profit',
  'all_product_analysis.view_location',
  'all_product_analysis.view_stock',
  'all_product_analysis.manage_product_links',
  'all_product_analysis.review_duplicates',
  'all_product_analysis.approve_merge',
  'all_product_analysis.manage_reconciliation',
  'all_product_analysis.manage_stock_count',
  'all_product_analysis.view_audit',
] as const;

export const ERP_GRANULAR_PERMISSION_KEYS: GranularPermission[] = [
  'orders.update_status',
  'orders.override_status',
  'orders.edit_delivered',
  'orders.delete',
  'orders.restore',
  'orders.permanent_delete',
  'orders.approve',
  'preorders.create',
  'products.manage',
  'stock.adjust',
  'customers.manage',
  ...CRM_PERMISSION_KEYS,
  ...LANDING_PERMISSION_KEYS,
  ...MARKETING_PERMISSION_KEYS,
  ...BEAUTY_PERMISSION_KEYS,
  ...INTEGRATION_PERMISSION_KEYS,
  ...SETTINGS_PERMISSION_KEYS,
  ...CUSTOM_DRESS_PERMISSION_KEYS,
  'sm.sheets.view',
  'sm.sheets.add',
  'sm.sheets.edit',
  'sm.sheets.delete',
  'sm.sheets.import',
  'sm.sheets.export',
  'sm.sync.manage',
  'sm.settings.manage',
  'sm.permissions.manage',
  'sm.google_accounts.manage',
  'ai_order.view',
  'ai_order.analyze',
  'ai_order.confirm',
  'ai_order.billing',
  ...PRODUCT_ANALYSIS_PERMISSION_KEYS,
  'payments.manage',
  'cashier.approve_deposit',
  'staff.manage',
  'settings.access',
];

export const GRANULAR_PERMISSION_LABELS: Record<GranularPermission, { en: string; bn: string }> = {
  view_website: { en: 'View Website', bn: 'ওয়েবসাইট দেখা' },
  edit_homepage: { en: 'Edit Homepage', bn: 'হোমপেজ এডিট' },
  manage_website_pages: { en: 'Manage Website Pages', bn: 'ওয়েবসাইট পেজ ম্যানেজমেন্ট' },
  publish_website: { en: 'Publish Website', bn: 'ওয়েবসাইট পাবলিশ' },
  manage_landing_pages: { en: 'Manage Landing Pages', bn: 'ল্যান্ডিং পেজ ম্যানেজমেন্ট' },
  create_landing_pages: { en: 'Create Landing Pages', bn: 'ল্যান্ডিং পেজ তৈরি' },
  edit_landing_pages: { en: 'Edit Landing Pages', bn: 'ল্যান্ডিং পেজ এডিট' },
  publish_landing_pages: { en: 'Publish Landing Pages', bn: 'ল্যান্ডিং পেজ পাবলিশ' },
  manage_templates: { en: 'Manage Templates', bn: 'টেমপ্লেট ম্যানেজমেন্ট' },
  'landing_pages.view': { en: 'Landing: View All Pages', bn: 'ল্যান্ডিং: সকল পেজ দেখা' },
  'landing_pages.create': { en: 'Landing: Create New Page', bn: 'ল্যান্ডিং: নতুন পেজ তৈরি' },
  'landing_pages.edit': { en: 'Landing: Edit Page & URL', bn: 'ল্যান্ডিং: পেজ ও ইউআরএল এডিট' },
  'landing_pages.delete': { en: 'Landing: Delete Page Permanently', bn: 'ল্যান্ডিং: পেজ ডিলিট' },
  'landing_pages.publish': { en: 'Landing: Publish & Schedule', bn: 'ল্যান্ডিং: পাবলিশ ও শিডিউল' },
  'landing_pages.archive': { en: 'Landing: Archive & Restore', bn: 'ল্যান্ডিং: আর্কাইভ ও রিস্টোর' },
  'landing_pages.import': { en: 'Landing: Import HTML / ZIP / JSON', bn: 'ল্যান্ডিং: ইমপোর্ট ও সিকিউরিটি স্ক্যান' },
  'landing_pages.templates.manage': { en: 'Landing: Manage Custom Templates', bn: 'ল্যান্ডিং: কাস্টম টেমপ্লেট ম্যানেজ' },
  'landing_pages.builder.use': { en: 'Landing: Visual Page Builder', bn: 'ল্যান্ডিং: ভিজ্যুয়াল পেজ বিল্ডার' },
  'landing_pages.analytics.view': { en: 'Landing: Conversion Analytics & Export', bn: 'ল্যান্ডিং: কনভার্শন অ্যানালিটিক্স' },
  'landing_pages.ab_testing.manage': { en: 'Landing: A/B Testing Controls', bn: 'ল্যান্ডিং: এ/বি টেস্টিং কন্ট্রোল' },
  'landing_pages.campaigns.manage': { en: 'Landing: Campaign & UTM Linking', bn: 'ল্যান্ডিং: ক্যাম্পেইন ও ইউটিএম লিংক' },
  'landing_pages.seo.manage': { en: 'Landing: SEO & Redirect Rules', bn: 'ল্যান্ডিং: এসইও ও রিডাইরেক্ট' },
  'landing_pages.forms.manage': { en: 'Landing: Forms Builder & Leads', bn: 'ল্যান্ডিং: ফর্ম বিল্ডার ও লিডস' },
  upload_media: { en: 'Upload Media', bn: 'মিডিয়া আপলোড' },
  delete_media: { en: 'Delete Media', bn: 'মিডিয়া ডিলিট' },
  manage_seo: { en: 'Manage SEO', bn: 'এসইও ম্যানেজমেন্ট' },
  edit_product_page_design: { en: 'Edit Product Page Design', bn: 'প্রোডাক্ট পেজ ডিজাইন এডিট' },
  manage_navigation: { en: 'Manage Navigation', bn: 'নেভিগেশন মেনু ম্যানেজমেন্ট' },
  restore_previous_versions: { en: 'Restore Previous Versions', bn: 'আগের ভার্সন রিস্টোর' },
  custom_code_access: { en: 'Custom HTML/JS Code Access (Super Admin)', bn: 'কাস্টম কোড অ্যাক্সেস (সুপার এডমিন)' },
  'exchange.view': { en: 'Exchange: View Requests & History', bn: 'এক্সচেঞ্জ: তালিকা ও হিস্টোরি দেখা' },
  'exchange.create': { en: 'Exchange: Create Exchange Bill', bn: 'এক্সচেঞ্জ: নতুন এক্সচেঞ্জ বিল তৈরি' },
  'exchange.assign_receiving_staff': { en: 'Exchange: Assign Receiving Staff', bn: 'এক্সচেঞ্জ: রিসিভিং স্টাফ অ্যাসাইন' },
  'exchange.receive_original_product': { en: 'Exchange: Receive Original Product', bn: 'এক্সচেঞ্জ: ফেরত পণ্য রিসিভ ও চেক' },
  'exchange.accept_received_product': { en: 'Exchange: Accept Received Product (Unlock Delivery)', bn: 'এক্সচেঞ্জ: পণ্য গ্রহণ ও ডেলিভারি আনলক' },
  'exchange.inspect_returned_product': { en: 'Exchange: Inspect Returned Stock', bn: 'এক্সচেঞ্জ: রিটার্ন স্টক ইনস্পেকশন' },
  'exchange.approve_stock_reentry': { en: 'Exchange: Approve Good Stock Re-entry', bn: 'এক্সচেঞ্জ: ভালো স্টক পুনরায় যুক্ত অনুমোদন' },
  'exchange.manage_status': { en: 'Exchange: Update Two-Way Status', bn: 'এক্সচেঞ্জ: টু-ওয়ে স্ট্যাটাস পরিবর্তন' },
  'exchange.manage_policy': { en: 'Exchange: Manage Exchange Policy & Limits', bn: 'এক্সচেঞ্জ: পলিসি ও সীমা সেটিংস' },
  'orders.update_status': { en: 'Orders: Sequential Status Update', bn: 'অর্ডার: ধারাবাহিক স্ট্যাটাস পরিবর্তন' },
  'orders.override_status': { en: 'Orders: Override Workflow Stages (Super Admin)', bn: 'অর্ডার: ওয়ার্কফ্লো ওভাররাইড (সুপার এডমিন)' },
  'orders.edit_delivered': { en: 'Orders: Edit/Change Delivered Orders (Super Admin)', bn: 'অর্ডার: ডেলিভার্ড অর্ডার পরিবর্তন (সুপার এডমিন)' },
  'orders.delete': { en: 'Orders: Move Orders to Deleted Trash', bn: 'অর্ডার: ডিলিটেড ট্র্যাশে পাঠানো' },
  'orders.restore': { en: 'Orders: Recover Deleted Orders', bn: 'অর্ডার: ডিলিট করা অর্ডার রিকভার' },
  'orders.permanent_delete': { en: 'Orders: Permanent Delete After Retention', bn: 'অর্ডার: স্থায়ী ডিলিট অনুমোদন' },
  'orders.approve': { en: 'Orders: Approve New Order to Pending', bn: 'অর্ডার: নতুন অর্ডার অ্যাপ্রুভ করা' },
  'preorders.create': { en: 'Preorders: Create Direct Preorders', bn: 'প্রি-অর্ডার: সরাসরি প্রি-অর্ডার তৈরি' },
  'products.manage': { en: 'Products: Create, Edit & Toggle Active Status', bn: 'পণ্য: পণ্য তৈরি, এডিট ও স্ট্যাটাস' },
  'stock.adjust': { en: 'Inventory: Stock Transfer & Batch Adjustment', bn: 'ইনভেন্টরি: স্টক ট্রান্সফার ও এডজাস্টমেন্ট' },
  'customers.manage': { en: 'Customers: Full CRM Umbrella Access', bn: 'কাস্টমার: সম্পূর্ণ সিআরএম অ্যাক্সেস' },
  'customers.view': { en: 'CRM: View Customer Directory', bn: 'সিআরএম: কাস্টমার তালিকা দেখা' },
  'customers.create': { en: 'CRM: Add New Customer', bn: 'সিআরএম: নতুন কাস্টমার যোগ' },
  'customers.edit': { en: 'CRM: Edit Customer & Status', bn: 'সিআরএম: কাস্টমার এডিট ও স্ট্যাটাস' },
  'customers.archive': { en: 'CRM: Archive / Restore Customer', bn: 'সিআরএম: কাস্টমার আর্কাইভ' },
  'customers.export': { en: 'CRM: Export CSV / Excel', bn: 'সিআরএম: সিএসভি / এক্সেল এক্সপোর্ট' },
  'customers.import': { en: 'CRM: Bulk Customer Import', bn: 'সিআরএম: কাস্টমার ইমপোর্ট' },
  'customer_groups.manage': { en: 'CRM: Manage Customer Groups', bn: 'সিআরএম: কাস্টমার গ্রুপ ম্যানেজ' },
  'customer_segments.manage': { en: 'CRM: Manage Dynamic Segments', bn: 'সিআরএম: ডাইনামিক সেগমেন্ট ম্যানেজ' },
  'customer_360.view': { en: 'CRM: View Customer 360 Profiles', bn: 'সিআরএম: কাস্টমার ৩৬০ প্রোফাইল দেখা' },
  'customer_notes.view': { en: 'CRM: View Customer Notes', bn: 'সিআরএম: কাস্টমার নোট দেখা' },
  'customer_notes.create': { en: 'CRM: Create Customer Notes', bn: 'সিআরএম: কাস্টমার নোট তৈরি' },
  'customer_notes.edit': { en: 'CRM: Edit / Resolve Notes', bn: 'সিআরএম: নোট এডিট ও সমাধান' },
  'customer_reviews.manage': { en: 'CRM: Moderate Customer Reviews', bn: 'সিআরএম: রিভিউ মডারেশন' },
  'customer_discounts.manage': { en: 'CRM: Manage Customer Discounts', bn: 'সিআরএম: ডিসকাউন্ট হাব ম্যানেজ' },
  'customer_referrals.manage': { en: 'CRM: Manage Referral Rewards', bn: 'সিআরএম: রেফারেল রিওয়ার্ড ম্যানেজ' },
  'customer_fraud.view': { en: 'CRM: View Fraud & Risk Queue', bn: 'সিআরএম: ফ্রড ও রিস্ক দেখা' },
  'customer_fraud.manage': { en: 'CRM: Block / Review High-Risk Customers', bn: 'সিআরএম: ফ্রড রিভিউ ও ব্লক নিয়ন্ত্রণ' },
  'payments.manage': { en: 'Payments: Bank/MFS Accounts & Settlements', bn: 'পেমেন্ট: ব্যাংক/এমএফএস অ্যাকাউন্ট ও সেটেলমেন্ট' },
  'cashier.approve_deposit': { en: 'Cashier: Approve or Reject Cash Handover Deposits', bn: 'ক্যাশিয়ার: ক্যাশ হ্যান্ডওভার ডিপোজিট অনুমোদন' },
  'staff.manage': { en: 'Staff & HR: Directory, Attendance & Leave Approval', bn: 'স্টাফ ও এইচআর: তালিকা, হাজিরা ও ছুটি অনুমোদন' },
  'settings.access': { en: 'Settings: Business, ID Series & Print Configuration', bn: 'সেটিংস: বিজনেস, আইডি সিরিজ ও প্রিন্ট কনফিগ' },
  'marketing.view': { en: 'Marketing: View Overview & Submenus', bn: 'মার্কেটিং: ওভারভিউ ও সাবমেনু দেখা' },
  'marketing.campaigns.manage': { en: 'Marketing: Manage Campaigns & Offers', bn: 'মার্কেটিং: ক্যাম্পেইন ম্যানেজমেন্ট' },
  'marketing.coupons.manage': { en: 'Marketing: Manage Promo Codes', bn: 'মার্কেটিং: প্রমো কোড ম্যানেজমেন্ট' },
  'marketing.automations.manage': { en: 'Marketing: Build & Toggle Automations', bn: 'মার্কেটিং: অটোমেশন ওয়ার্কফ্লো' },
  'marketing.audiences.manage': { en: 'Marketing: Build & Export Audiences', bn: 'মার্কেটিং: অডিয়েন্স টার্গেটিং' },
  'marketing.email.manage': { en: 'Marketing: Email Campaigns & Subscribers', bn: 'মার্কেটিং: ইমেইল ক্যাম্পেইন' },
  'marketing.referrals.manage': { en: 'Marketing: Referral Campaigns', bn: 'মার্কেটিং: রেফারেল ক্যাম্পেইন' },
  'marketing.forms.manage': { en: 'Marketing: Lead & Signup Forms', bn: 'মার্কেটিং: সাইনআপ ও লিড ফর্ম' },
  'marketing.channels.manage': { en: 'Marketing: Ads, Pixels & Channel Integrations', bn: 'মার্কেটিং: অ্যাড ও চ্যানেল ইন্টিগ্রেশন' },
  'marketing.analytics.view': { en: 'Marketing: View Marketing Analytics', bn: 'মার্কেটিং: অ্যানালিটিক্স দেখা' },
  'marketing.calendar.manage': { en: 'Marketing: Manage Marketing Calendar', bn: 'মার্কেটিং: মার্কেটিং ক্যালেন্ডার' },
  'marketing.reports.export': { en: 'Marketing: View & Export Marketing Reports', bn: 'মার্কেটিং: রিপোর্ট ও এক্সপোর্ট' },
  'beauty.dashboard.view': { en: 'Beauty: View Parlour Dashboard', bn: 'বিউটি: পার্লার ড্যাশবোর্ড দেখা' },
  'beauty.bookings.manage': { en: 'Beauty: Manage Bookings, Queue & Calendar', bn: 'বিউটি: বুকিং, কিউ ও ক্যালেন্ডার ম্যানেজ' },
  'beauty.services.manage': { en: 'Beauty: Manage Services, Categories & Combos', bn: 'বিউটি: সেবা, ক্যাটাগরি ও কম্বো ম্যানেজ' },
  'beauty.artists.manage': { en: 'Beauty: Manage Artists, Schedules & Rooms', bn: 'বিউটি: আর্টিস্ট ও শিডিউল ম্যানেজ' },
  'beauty.customers.view': { en: 'Beauty: View Beauty Customers & Consultations', bn: 'বিউটি: কাস্টমার ও কনসালটেশন দেখা' },
  'beauty.invoices.create': { en: 'Beauty: Create Beauty Invoices & POS Bills', bn: 'বিউটি: ইনভয়েস ও বিল তৈরি' },
  'beauty.payments.collect': { en: 'Beauty: Collect Beauty Payments & Due', bn: 'বিউটি: পেমেন্ট ও বকেয়া সংগ্রহ' },
  'beauty.refunds.process': { en: 'Beauty: Process Beauty Refunds', bn: 'বিউটি: রিফান্ড প্রক্রিয়া' },
  'beauty.inventory.manage': { en: 'Beauty: Manage Beauty Products & Consumables', bn: 'বিউটি: ইনভেন্টরি ও কনজিউমেবল ম্যানেজ' },
  'beauty.stock.adjust': { en: 'Beauty: Adjust & Transfer Beauty Stock', bn: 'বিউটি: স্টক অ্যাডজাস্টমেন্ট ও ট্রান্সফার' },
  'beauty.facility_care.manage': { en: 'Beauty: Manage Facility Hygiene, Sterilization & Safety', bn: 'বিউটি: ফ্যাসিলিটি কেয়ার ও নিরাপত্তা ম্যানেজ' },
  'beauty.overview.view': { en: 'Beauty: View Dashboard Overview', bn: 'বিউটি: ওভারভিউ দেখা' },
  'beauty.services.view': { en: 'Beauty: View Services', bn: 'বিউটি: সেবাসমূহ দেখা' },
  'beauty.services.create': { en: 'Beauty: Create Services', bn: 'বিউটি: নতুন সেবা তৈরি' },
  'beauty.services.edit': { en: 'Beauty: Edit Services', bn: 'বিউটি: সেবা এডিট' },
  'beauty.services.delete': { en: 'Beauty: Delete Services', bn: 'বিউটি: সেবা ডিলিট' },
  'beauty.categories.manage': { en: 'Beauty: Manage Categories & Subcategories', bn: 'বিউটি: ক্যাটাগরি ম্যানেজমেন্ট' },
  'beauty.packages.manage': { en: 'Beauty: Manage Packages & Memberships', bn: 'বিউটি: প্যাকেজ ও মেম্বারশিপ ম্যানেজমেন্ট' },
  'beauty.bookings.view': { en: 'Beauty: View Bookings', bn: 'বিউটি: বুকিং দেখা' },
  'beauty.bookings.create': { en: 'Beauty: Create In-Parlour Bookings', bn: 'বিউটি: ইন-পার্লার বুকিং তৈরি' },
  'beauty.bookings.confirm': { en: 'Beauty: Confirm Bookings', bn: 'বিউটি: বুকিং কনফার্ম' },
  'beauty.bookings.reject': { en: 'Beauty: Reject Bookings', bn: 'বিউটি: বুকিং রিজেক্ট' },
  'beauty.bookings.reschedule': { en: 'Beauty: Reschedule Bookings', bn: 'বিউটি: বুকিং রিশিডিউল' },
  'beauty.bookings.cancel': { en: 'Beauty: Cancel Bookings', bn: 'বিউটি: বুকিং বাতিল' },
  'beauty.bookings.checkin': { en: 'Beauty: Check In Guests', bn: 'বিউটি: গেস্ট চেক-ইন' },
  'beauty.bookings.complete': { en: 'Beauty: Complete Appointments', bn: 'বিউটি: সেবা সম্পন্ন করা' },
  'beauty.bookings.no_show': { en: 'Beauty: Mark No Show', bn: 'বিউটি: নো-শো মার্ক করা' },
  'beauty.bookings.assign_staff': { en: 'Beauty: Assign Staff & Branch', bn: 'বিউটি: স্টাফ ও শাখা অ্যাসাইন' },
  'beauty.bookings.payment': { en: 'Beauty: Collect Booking Payment', bn: 'বিউটি: বুকিং পেমেন্ট গ্রহণ' },
  'beauty.bookings.refund': { en: 'Beauty: Process Booking Refunds', bn: 'বিউটি: বুকিং রিফান্ড' },
  'beauty.calendar.view': { en: 'Beauty: View Booking Calendar', bn: 'বিউটি: বুকিং ক্যালেন্ডার দেখা' },
  'beauty.calendar.manage_slots': { en: 'Beauty: Block & Manage Calendar Slots', bn: 'বিউটি: স্লট ব্লক ও ম্যানেজমেন্ট' },
  'beauty.staff.view': { en: 'Beauty: View Specialists & Schedules', bn: 'বিউটি: বিশেষজ্ঞ ও শিডিউল দেখা' },
  'beauty.staff.manage': { en: 'Beauty: Manage Specialists & Schedules', bn: 'বিউটি: বিশেষজ্ঞ ও শিডিউল ম্যানেজ' },
  'beauty.branches.view': { en: 'Beauty: View Parlour Branches', bn: 'বিউটি: পার্লার শাখা দেখা' },
  'beauty.branches.manage': { en: 'Beauty: Manage Branches, Hours & Holidays', bn: 'বিউটি: শাখা ও সময়সূচী ম্যানেজ' },
  'beauty.reviews.manage': { en: 'Beauty: Moderate Service Reviews', bn: 'বিউটি: সার্ভিস রিভিউ মডারেশন' },
  'beauty.gallery.manage': { en: 'Beauty: Manage Salon Gallery', bn: 'বিউটি: গ্যালারি ম্যানেজমেন্ট' },
  'beauty.offers.manage': { en: 'Beauty: Manage Parlour Offers', bn: 'বিউটি: অফার ম্যানেজমেন্ট' },
  'beauty.settings.manage': { en: 'Beauty: Manage Parlour Settings & Policies', bn: 'বিউটি: সেটিংস ও পলিসি ম্যানেজ' },
  'beauty.reports.view': { en: 'Beauty: View & Export Beauty Reports', bn: 'বিউটি: রিপোর্ট দেখা ও এক্সপোর্ট' },
  'integrations.view': { en: 'Integrations: View Integrations Overview', bn: 'ইন্টিগ্রেশন: ওভারভিউ দেখা' },
  'integrations.connections.manage': { en: 'Integrations: Manage Connections & Providers', bn: 'ইন্টিগ্রেশন: কানেকশন ও প্রোভাইডার ম্যানেজ' },
  'integrations.website.manage': { en: 'Integrations: Manage Website Connection', bn: 'ইন্টিগ্রেশন: ওয়েবসাইট কানেকশন ম্যানেজ' },
  'integrations.sync.manage': { en: 'Integrations: Manage Store Sync & Jobs', bn: 'ইন্টিগ্রেশন: স্টোর সিঙ্ক ম্যানেজ' },
  'integrations.tracking.manage': { en: 'Integrations: Manage Tracking & Analytics', bn: 'ইন্টিগ্রেশন: ট্র্যাকিং ও পিক্সেল ম্যানেজ' },
  'integrations.security.manage': { en: 'Integrations: Manage Order Security', bn: 'ইন্টিগ্রেশন: অর্ডার সিকিউরিটি ম্যানেজ' },
  'integrations.fraud.manage': { en: 'Integrations: Manage Fraud Check & Risk', bn: 'ইন্টিগ্রেশন: ফ্রড চেক ও রিস্ক ম্যানেজ' },
  'integrations.otp.manage': { en: 'Integrations: Manage Customer OTP Verification', bn: 'ইন্টিগ্রেশন: ওটিপি ভেরিফিকেশন ম্যানেজ' },
  'integrations.tokens.manage': { en: 'Integrations: Manage API Tokens', bn: 'ইন্টিগ্রেশন: এপিআই টোকেন ম্যানেজ' },
  'integrations.keys.manage': { en: 'Integrations: Manage API Keys', bn: 'ইন্টিগ্রেশন: এপিআই কী ম্যানেজ' },
  'integrations.webhooks.manage': { en: 'Integrations: Manage Webhooks & Callbacks', bn: 'ইন্টিগ্রেশন: ওয়েবহুক ম্যানেজ' },
  'integrations.endpoints.manage': { en: 'Integrations: Manage API Endpoints & Settings', bn: 'ইন্টিগ্রেশন: এন্ডপয়েন্ট ও সেটিংস ম্যানেজ' },
  'integrations.logs.view': { en: 'Integrations: View API & Sync Logs', bn: 'ইন্টিগ্রেশন: এপিআই ও সিঙ্ক লগ দেখা' },
  'integrations.errors.view': { en: 'Integrations: View API Error Logs', bn: 'ইন্টিগ্রেশন: এরর লগ দেখা' },
  'integrations.diagnostics.run': { en: 'Integrations: Run API & Website Diagnostics', bn: 'ইন্টিগ্রেশন: ডায়াগনস্টিকস চালানো' },
  'integrations.rules.manage': { en: 'Integrations: Manage Security & Sync Rules', bn: 'ইন্টিগ্রেশন: সিকিউরিটি রুলস ম্যানেজ' },
  'integrations.blocklists.manage': { en: 'Integrations: Manage Block & Allow Lists', bn: 'ইন্টিগ্রেশন: ব্লক ও অ্যালাউ লিস্ট ম্যানেজ' },
  'integrations.reviews.approve': { en: 'Integrations: Approve Manual Review Orders', bn: 'ইন্টিগ্রেশন: ম্যানুয়াল রিভিউ অর্ডার অনুমোদন' },
  'settings.general.manage': { en: 'Settings: Manage General Preferences', bn: 'সেটিংস: জেনারেল প্রেফারেন্স ম্যানেজ' },
  'settings.website.manage': { en: 'Settings: Manage Website & Storefront', bn: 'সেটিংস: ওয়েবসাইট সেটিংস ম্যানেজ' },
  'settings.orders.manage': { en: 'Settings: Manage Order Rules & Status Flow', bn: 'সেটিংস: অর্ডার ও রুলস ম্যানেজ' },
  'settings.delivery.manage': { en: 'Settings: Manage Delivery Charges & Areas', bn: 'সেটিংস: ডেলিভারি ও এরিয়া ম্যানেজ' },
  'settings.payments.manage': { en: 'Settings: Manage Payment & Tax Rules', bn: 'সেটিংস: পেমেন্ট ও ট্যাক্স ম্যানেজ' },
  'settings.business.manage': { en: 'Settings: Manage Business & Invoice Print', bn: 'সেটিংস: বিজনেস ও ইনভয়েস ম্যানেজ' },
  'settings.notifications.manage': { en: 'Settings: Manage Notifications & Templates', bn: 'সেটিংস: নোটিফিকেশন ম্যানেজ' },
  'settings.backup.create': { en: 'Settings: Create Backups & Sanitized Exports', bn: 'সেটিংস: ব্যাকআপ ও এক্সপোর্ট তৈরি' },
  'settings.backup.restore': { en: 'Settings: Execute Backup Restore & Verification', bn: 'সেটিংস: ব্যাকআপ রিস্টোর ও যাচাই' },
  'settings.backup.danger_zone': { en: 'Settings: Danger Zone (Founder Only)', bn: 'সেটিংস: ডেঞ্জার জোন (শুধুমাত্র ফাউন্ডার)' },
  'settings.security.manage': { en: 'Settings: Manage Security, 2FA & Sessions', bn: 'সেটিংস: সিকিউরিটি ও ২এফএ ম্যানেজ' },
  'settings.system.manage': { en: 'Settings: Manage System, Cache, Locale & Maintenance', bn: 'সেটিংস: সিস্টেম ও মেইনটেন্যান্স ম্যানেজ' },
  'cdp.orders.view': { en: 'Custom Dress: View Order Book', bn: 'কাস্টম ড্রেস: অর্ডার বুক দেখা' },
  'cdp.orders.create': { en: 'Custom Dress: Create Orders', bn: 'কাস্টম ড্রেস: অর্ডার তৈরি' },
  'cdp.orders.edit': { en: 'Custom Dress: Edit Orders', bn: 'কাস্টম ড্রেস: অর্ডার এডিট' },
  'cdp.orders.cancel': { en: 'Custom Dress: Cancel Orders', bn: 'কাস্টম ড্রেস: অর্ডার বাতিল' },
  'cdp.designs.manage': { en: 'Custom Dress: Manage Design Catalog', bn: 'কাস্টম ড্রেস: ডিজাইন ক্যাটালগ ম্যানেজ' },
  'cdp.production.assign_karigor': { en: 'Custom Dress: Assign Karigor', bn: 'কাস্টম ড্রেস: কারিগর অ্যাসাইন' },
  'cdp.production.send_work': { en: 'Custom Dress: Send Work to Karigor', bn: 'কাস্টম ড্রেস: কারিগরকে কাজ পাঠানো' },
  'cdp.production.receive_work': { en: 'Custom Dress: Receive Karigor Work', bn: 'কাস্টম ড্রেস: কারিগরের কাজ রিসিভ' },
  'cdp.karigor.payments.view': { en: 'Custom Dress: View Karigor Payments', bn: 'কাস্টম ড্রেস: কারিগর পেমেন্ট দেখা' },
  'cdp.karigor.payments.record': { en: 'Custom Dress: Record Karigor Payments', bn: 'কাস্টম ড্রেস: কারিগর পেমেন্ট এন্ট্রি' },
  'cdp.tailoring.assign': { en: 'Custom Dress: Assign Tailor', bn: 'কাস্টম ড্রেস: টেইলার অ্যাসাইন' },
  'cdp.tailoring.send': { en: 'Custom Dress: Send to Tailor', bn: 'কাস্টম ড্রেস: টেইলারে পাঠানো' },
  'cdp.tailoring.receive': { en: 'Custom Dress: Receive Tailor Work', bn: 'কাস্টম ড্রেস: টেইলারের কাজ রিসিভ' },
  'cdp.tailor.payments.view': { en: 'Custom Dress: View Tailor Payments', bn: 'কাস্টম ড্রেস: টেইলার পেমেন্ট দেখা' },
  'cdp.tailor.payments.record': { en: 'Custom Dress: Record Tailor Payments', bn: 'কাস্টম ড্রেস: টেইলার পেমেন্ট এন্ট্রি' },
  'cdp.qc.perform': { en: 'Custom Dress: Perform Quality Check', bn: 'কাস্টম ড্রেস: কোয়ালিটি চেক করা' },
  'cdp.qc.approve': { en: 'Custom Dress: Approve Quality Check', bn: 'কাস্টম ড্রেস: কোয়ালিটি অনুমোদন' },
  'cdp.customer.address.manage': { en: 'Custom Dress: Manage Customer Lookup & Address', bn: 'কাস্টম ড্রেস: কাস্টমার ও ঠিকানা ম্যানেজ' },
  'cdp.billing.generate': { en: 'Custom Dress: Generate Final Invoice', bn: 'কাস্টম ড্রেস: চূড়ান্ত ইনভয়েস তৈরি' },
  'cdp.billing.edit_draft': { en: 'Custom Dress: Edit Billing Draft & Charges', bn: 'কাস্টম ড্রেস: বিলিং ড্রাফট এডিট' },
  'cdp.courier.book': { en: 'Custom Dress: Book Courier & Dispatch', bn: 'কাস্টম ড্রেস: কুরিয়ার বুকিং ও ডিসপ্যাচ' },
  'cdp.costs.view': { en: 'Custom Dress: View Production Costs & Margins', bn: 'কাস্টম ড্রেস: প্রোডাকশন খরচ ও মার্জিন দেখা' },
  'cdp.reports.view': { en: 'Custom Dress: View & Export Reports', bn: 'কাস্টম ড্রেস: রিপোর্ট দেখা ও এক্সপোর্ট' },
  'cdp.import.run': { en: 'Custom Dress: Import Google Sheet CSV/TSV', bn: 'কাস্টম ড্রেস: গুগল শিট ইমপোর্ট' },
  'cdp.settings.manage': { en: 'Custom Dress: Manage Production Settings', bn: 'কাস্টম ড্রেস: প্রোডাকশন সেটিংস ম্যানেজ' },
  'sm.sheets.view': { en: 'Sheet Management: View Sheets & Dashboard', bn: 'শিট: ড্যাশবোর্ড ও শিট দেখা' },
  'sm.sheets.add': { en: 'Sheet Management: Add Rows / Tabs / Sheets', bn: 'শিট: রো, ট্যাব ও শিট যোগ' },
  'sm.sheets.edit': { en: 'Sheet Management: Edit Worksheet Cells', bn: 'শিট: ওয়ার্কশিট সেল এডিট' },
  'sm.sheets.delete': { en: 'Sheet Management: Delete Rows / Disconnect Sheets', bn: 'শিট: রো ও শিট ডিলিট' },
  'sm.sheets.import': { en: 'Sheet Management: Import Excel / CSV / Google Sheets', bn: 'শিট: এক্সেল/গুগল শিট ইমপোর্ট' },
  'sm.sheets.export': { en: 'Sheet Management: Export Excel / CSV', bn: 'শিট: এক্সেল/সিএসভি এক্সপোর্ট' },
  'sm.sync.manage': { en: 'Sheet Management: Run Sync & Resolve Conflicts', bn: 'শিট: লাইভ সিঙ্ক ও কনফ্লিক্ট সমাধান' },
  'sm.settings.manage': { en: 'Sheet Management: Manage Sheet Settings', bn: 'শিট: সেটিংস ম্যানেজমেন্ট' },
  'sm.permissions.manage': { en: 'Sheet Management: Manage Sheet Permissions', bn: 'শিট: পারমিশন ম্যানেজমেন্ট' },
  'sm.google_accounts.manage': { en: 'Sheet Management: Manage Google Accounts', bn: 'শিট: গুগল অ্যাকাউন্ট ম্যানেজমেন্ট' },
  'ai_order.view': { en: 'AI Order: View AI Order Workspace', bn: 'এআই অর্ডার: ওয়ার্কস্পেস দেখা' },
  'ai_order.analyze': { en: 'AI Order: Analyze & Extract Text', bn: 'এআই অর্ডার: টেক্সট অ্যানালাইজ' },
  'ai_order.confirm': { en: 'AI Order: Confirm Order into ERP & Sheet', bn: 'এআই অর্ডার: অর্ডার কনফার্ম' },
  'ai_order.billing': { en: 'AI Order: Generate AI Order Invoice', bn: 'এআই অর্ডার: অটো ইনভয়েস তৈরি' },
  'all_product_analysis.view': { en: 'Product Analysis: View Unified Dashboard', bn: 'প্রোডাক্ট অ্যানালাইসিস: ড্যাশবোর্ড দেখা' },
  'all_product_analysis.export': { en: 'Product Analysis: Export CSV / Excel / Print', bn: 'প্রোডাক্ট অ্যানালাইসিস: এক্সপোর্ট ও প্রিন্ট' },
  'all_product_analysis.view_cost': { en: 'Product Analysis: View Buying Cost & Valuation', bn: 'প্রোডাক্ট অ্যানালাইসিস: ক্রয়মূল্য ও ভ্যালুয়েশন দেখা' },
  'all_product_analysis.view_profit': { en: 'Product Analysis: View Gross Profit & Margin', bn: 'প্রোডাক্ট অ্যানালাইসিস: প্রফিট ও মার্জিন দেখা' },
  'all_product_analysis.view_location': { en: 'Product Analysis: View All Location Breakdown', bn: 'প্রোডাক্ট অ্যানালাইসিস: সকল লোকেশন দেখা' },
  'all_product_analysis.view_stock': { en: 'Product Analysis: View Stock & Reservations', bn: 'প্রোডাক্ট অ্যানালাইসিস: স্টক ও রিজার্ভ দেখা' },
  'all_product_analysis.manage_product_links': { en: 'Product Analysis: Link Central Products & Locations', bn: 'প্রোডাক্ট অ্যানালাইসিস: সেন্ট্রাল লিংক ও লোকেশন এন্ট্রি' },
  'all_product_analysis.review_duplicates': { en: 'Product Analysis: Review & Ignore Duplicates', bn: 'প্রোডাক্ট অ্যানালাইসিস: ডুপ্লিকেট রিভিউ' },
  'all_product_analysis.approve_merge': { en: 'Product Analysis: Authorize Product Merge', bn: 'প্রোডাক্ট অ্যানালাইসিস: মার্জ অনুমোদন' },
  'all_product_analysis.manage_reconciliation': { en: 'Product Analysis: Submit & Approve Reconciliation', bn: 'প্রোডাক্ট অ্যানালাইসিস: স্টক রিকনসিলিয়েশন' },
  'all_product_analysis.manage_stock_count': { en: 'Product Analysis: Run & Approve Stock Count', bn: 'প্রোডাক্ট অ্যানালাইসিস: স্টক কাউন্ট সেশন' },
  'all_product_analysis.view_audit': { en: 'Product Analysis: View Immutable Audit Trail', bn: 'প্রোডাক্ট অ্যানালাইসিস: অডিট ট্রেইল দেখা' },
};

export type AppModule =
  | 'overview'
  | 'website'
  | 'dress'
  | 'skincare'
  | 'beauty-parlour'
  | 'orders'
  | 'sales-pos'
  | 'products'
  | 'purchase'
  | 'customers'
  | 'delivery'
  | 'landing-pages'
  | 'marketing'
  | 'payments'
  | 'hr-staff'
  | 'reports'
  | 'notifications'
  | 'integrations'
  | 'settings';

export type LegacyAppModule = AppModule | 'marketing-website' | 'operations';

export interface RoleDefinition {
  name: UserRole;
  description: string;
  allowedModules: AppModule[];
  allowedActions: PermissionAction[];
  granularPermissions: GranularPermission[];
  isCustom?: boolean;
}

const ALL_MODULES: AppModule[] = [
  'overview',
  'website',
  'dress',
  'skincare',
  'beauty-parlour',
  'orders',
  'sales-pos',
  'products',
  'purchase',
  'customers',
  'delivery',
  'landing-pages',
  'marketing',
  'payments',
  'hr-staff',
  'reports',
  'notifications',
  'integrations',
  'settings',
];

const STANDARD_ADMIN_PERMISSIONS: GranularPermission[] = [
  'view_website',
  'edit_homepage',
  'manage_website_pages',
  'publish_website',
  'manage_landing_pages',
  'create_landing_pages',
  'edit_landing_pages',
  'publish_landing_pages',
  'manage_templates',
  'upload_media',
  'delete_media',
  'manage_seo',
  'edit_product_page_design',
  'manage_navigation',
  'restore_previous_versions',
  'exchange.view',
  'exchange.create',
  'exchange.assign_receiving_staff',
  'exchange.receive_original_product',
  'exchange.accept_received_product',
  'exchange.inspect_returned_product',
  'exchange.approve_stock_reentry',
  'exchange.manage_status',
  'exchange.manage_policy',
  'orders.update_status',
  'orders.delete',
  'orders.restore',
  'orders.approve',
  'preorders.create',
  'products.manage',
  'stock.adjust',
  'customers.manage',
  ...CRM_PERMISSION_KEYS,
  ...LANDING_PERMISSION_KEYS,
  ...MARKETING_PERMISSION_KEYS,
  ...BEAUTY_PERMISSION_KEYS,
  ...INTEGRATION_PERMISSION_KEYS,
  ...CUSTOM_DRESS_PERMISSION_KEYS,
  'sm.sheets.view',
  'sm.sheets.add',
  'sm.sheets.edit',
  'sm.sheets.delete',
  'sm.sheets.import',
  'sm.sheets.export',
  'sm.sync.manage',
  'sm.settings.manage',
  'sm.permissions.manage',
  'sm.google_accounts.manage',
  'ai_order.view',
  'ai_order.analyze',
  'ai_order.confirm',
  'ai_order.billing',
  ...PRODUCT_ANALYSIS_PERMISSION_KEYS,
  'settings.general.manage',
  'settings.website.manage',
  'settings.orders.manage',
  'settings.delivery.manage',
  'settings.payments.manage',
  'settings.business.manage',
  'settings.notifications.manage',
  'settings.backup.create',
  'settings.backup.restore',
  'settings.security.manage',
  'settings.system.manage',
  'payments.manage',
  'cashier.approve_deposit',
  'staff.manage',
  'settings.access',
];

const SUPER_ADMIN_ONLY_PERMISSIONS: GranularPermission[] = [
  'custom_code_access',
  'orders.override_status',
  'orders.edit_delivered',
  'orders.permanent_delete',
];

export const SYSTEM_ROLES: Record<UserRole, RoleDefinition> = {
  Founder: {
    name: 'Founder',
    description: 'Platform owner & founder with irrevocable full access across finance, HR, system settings, and security governance.',
    allowedModules: [...ALL_MODULES],
    allowedActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'],
    granularPermissions: [...STANDARD_ADMIN_PERMISSIONS, ...SUPER_ADMIN_ONLY_PERMISSIONS, 'settings.backup.danger_zone'],
  },
  'Super Admin': {
    name: 'Super Admin',
    description: 'Complete unrestricted control over all orders, Delivered overrides, RBAC grants, code, and system configuration.',
    allowedModules: [...ALL_MODULES],
    allowedActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'],
    granularPermissions: [...STANDARD_ADMIN_PERMISSIONS, ...SUPER_ADMIN_ONLY_PERMISSIONS],
  },
  Admin: {
    name: 'Admin',
    description: 'Operational business administration across ERP, CMS, Exchange Policy & Inventory (Delivered lock applies unless granted by Super Admin).',
    allowedModules: [...ALL_MODULES],
    allowedActions: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'manage_settings'],
    granularPermissions: [...STANDARD_ADMIN_PERMISSIONS],
  },
  Manager: {
    name: 'Manager',
    description: 'Team, exchange receiving, inventory & outlet management (cannot delete Delivered orders or access system settings).',
    allowedModules: [
      'overview',
      'website',
      'dress',
      'skincare',
      'beauty-parlour',
      'orders',
      'sales-pos',
      'products',
      'purchase',
      'customers',
      'delivery',
      'landing-pages',
      'marketing',
      'payments',
      'hr-staff',
      'reports',
      'integrations',
      'notifications',
    ],
    allowedActions: ['view', 'create', 'edit', 'approve', 'export'],
    granularPermissions: [
      'view_website',
      'edit_homepage',
      'manage_website_pages',
      'publish_website',
      'manage_landing_pages',
      'create_landing_pages',
      'edit_landing_pages',
      'publish_landing_pages',
      'manage_templates',
      'upload_media',
      'manage_seo',
      'edit_product_page_design',
      'manage_navigation',
      'restore_previous_versions',
      'exchange.view',
      'exchange.create',
      'exchange.assign_receiving_staff',
      'exchange.receive_original_product',
      'exchange.accept_received_product',
      'exchange.inspect_returned_product',
      'exchange.approve_stock_reentry',
      'exchange.manage_status',
      'orders.update_status',
      'orders.approve',
      'orders.restore',
      'preorders.create',
      'products.manage',
      'stock.adjust',
      'customers.manage',
      ...CRM_PERMISSION_KEYS,
      'landing_pages.view',
      'landing_pages.create',
      'landing_pages.edit',
      'landing_pages.publish',
      'landing_pages.archive',
      'landing_pages.import',
      'landing_pages.templates.manage',
      'landing_pages.builder.use',
      'landing_pages.analytics.view',
      'landing_pages.ab_testing.manage',
      'landing_pages.campaigns.manage',
      'landing_pages.seo.manage',
      'landing_pages.forms.manage',
      ...MARKETING_PERMISSION_KEYS,
      ...BEAUTY_PERMISSION_KEYS.filter((p) => p !== 'beauty.services.delete' && p !== 'beauty.settings.manage'),
      'payments.manage',
      'cashier.approve_deposit',
      'staff.manage',
      ...CUSTOM_DRESS_PERMISSION_KEYS.filter((p) => p !== 'cdp.settings.manage'),
      ...INTEGRATION_PERMISSION_KEYS,
      ...PRODUCT_ANALYSIS_PERMISSION_KEYS.filter((p) => p !== 'all_product_analysis.approve_merge'),
    ],
  },
  'HR Manager': {
    name: 'HR Manager',
    description: 'Full human resources authority across recruitment, onboarding, attendance, leaves, payroll, documents, and staff lifecycle.',
    allowedModules: ['overview', 'hr-staff', 'reports', 'notifications'],
    allowedActions: ['view', 'create', 'edit', 'approve', 'export'],
    granularPermissions: ['view_website', 'staff.manage', 'customers.view'],
  },
  Accountant: {
    name: 'Accountant',
    description: 'Financial ledger, bank/MFS accounts, settlements, reconciliation, tax, budget, and P&L reports.',
    allowedModules: ['overview', 'beauty-parlour', 'orders', 'purchase', 'payments', 'reports', 'notifications'],
    allowedActions: ['view', 'create', 'edit', 'approve', 'export'],
    granularPermissions: [
      'view_website',
      'exchange.view',
      'payments.manage',
      'cashier.approve_deposit',
      'beauty.overview.view',
      'beauty.bookings.view',
      'beauty.bookings.payment',
      'beauty.reports.view',
      'all_product_analysis.view',
      'all_product_analysis.export',
      'all_product_analysis.view_cost',
      'all_product_analysis.view_profit',
      'all_product_analysis.view_stock',
      'all_product_analysis.view_location',
      'all_product_analysis.view_audit',
    ],
  },
  'Sales Manager': {
    name: 'Sales Manager',
    description: 'Showroom POS, orders, CRM insights, discounts, and revenue reporting.',
    allowedModules: ['overview', 'dress', 'skincare', 'beauty-parlour', 'orders', 'sales-pos', 'customers', 'reports', 'notifications'],
    allowedActions: ['view', 'create', 'edit', 'approve', 'export'],
    granularPermissions: [
      'view_website',
      'orders.update_status',
      'orders.approve',
      'preorders.create',
      'customers.manage',
      ...CRM_PERMISSION_KEYS,
      'exchange.view',
      'exchange.create',
      'beauty.overview.view',
      'beauty.bookings.view',
      'beauty.bookings.create',
      'beauty.reports.view',
      'all_product_analysis.view',
      'all_product_analysis.view_location',
      'all_product_analysis.view_stock',
    ],
  },
  'Inventory Manager': {
    name: 'Inventory Manager',
    description: 'Product stock control, warehouse transfers, batch adjustments & returned stock inspection.',
    allowedModules: ['overview', 'dress', 'skincare', 'products', 'purchase', 'reports', 'notifications'],
    allowedActions: ['view', 'create', 'edit', 'approve', 'export'],
    granularPermissions: [
      'view_website',
      'upload_media',
      'products.manage',
      'stock.adjust',
      'exchange.view',
      'exchange.receive_original_product',
      'exchange.inspect_returned_product',
      'exchange.approve_stock_reentry',
      'all_product_analysis.view',
      'all_product_analysis.export',
      'all_product_analysis.view_location',
      'all_product_analysis.view_stock',
      'all_product_analysis.manage_product_links',
      'all_product_analysis.review_duplicates',
      'all_product_analysis.manage_reconciliation',
      'all_product_analysis.manage_stock_count',
      'all_product_analysis.view_audit',
    ],
  },
  'Order Manager': {
    name: 'Order Manager',
    description: 'Order pipeline processing, two-way exchange creation, preorders & dispatch.',
    allowedModules: ['overview', 'orders', 'delivery', 'customers', 'reports', 'integrations', 'notifications'],
    allowedActions: ['view', 'create', 'edit', 'export'],
    granularPermissions: [
      'view_website',
      'orders.update_status',
      'orders.approve',
      'preorders.create',
      'cdp.orders.view',
      'cdp.orders.create',
      'cdp.orders.edit',
      'cdp.production.assign_karigor',
      'cdp.production.send_work',
      'cdp.production.receive_work',
      'cdp.tailoring.assign',
      'cdp.tailoring.send',
      'cdp.tailoring.receive',
      'cdp.qc.perform',
      'cdp.qc.approve',
      'cdp.customer.address.manage',
      'cdp.billing.generate',
      'cdp.courier.book',
      'cdp.reports.view',
      'customers.manage',
      'customers.view',
      'customers.create',
      'customers.edit',
      'customers.export',
      'customer_360.view',
      'customer_notes.view',
      'customer_notes.create',
      'customer_fraud.view',
      'integrations.view',
      'integrations.security.manage',
      'integrations.fraud.manage',
      'integrations.otp.manage',
      'integrations.reviews.approve',
      'exchange.view',
      'exchange.create',
      'exchange.assign_receiving_staff',
      'exchange.receive_original_product',
      'exchange.accept_received_product',
      'exchange.manage_status',
    ],
  },
  'Courier Operator': {
    name: 'Courier Operator',
    description: 'Shipment booking, return pickup logging, parcel tracking and courier status progression.',
    allowedModules: ['overview', 'delivery', 'orders', 'notifications'],
    allowedActions: ['view', 'create', 'edit'],
    granularPermissions: ['view_website', 'orders.update_status', 'exchange.view', 'exchange.receive_original_product', 'cdp.orders.view', 'cdp.courier.book', 'cdp.customer.address.manage'],
  },
  'Marketing Manager': {
    name: 'Marketing Manager',
    description: 'Drafts, SEO, promotional banners, landing templates, CRM campaigns & media uploads.',
    allowedModules: ['overview', 'website', 'dress', 'skincare', 'beauty-parlour', 'landing-pages', 'marketing', 'customers', 'reports', 'notifications'],
    allowedActions: ['view', 'create', 'edit', 'export'],
    granularPermissions: [
      'view_website',
      'edit_homepage',
      'manage_website_pages',
      'manage_landing_pages',
      'create_landing_pages',
      'edit_landing_pages',
      'manage_templates',
      'landing_pages.view',
      'landing_pages.create',
      'landing_pages.edit',
      'landing_pages.archive',
      'landing_pages.import',
      'landing_pages.templates.manage',
      'landing_pages.builder.use',
      'landing_pages.analytics.view',
      'landing_pages.ab_testing.manage',
      'landing_pages.campaigns.manage',
      'landing_pages.seo.manage',
      'landing_pages.forms.manage',
      'upload_media',
      'manage_seo',
      'edit_product_page_design',
      'manage_navigation',
      'customers.manage',
      'customers.view',
      'customers.export',
      'customer_groups.manage',
      'customer_segments.manage',
      'customer_360.view',
      'customer_reviews.manage',
      'customer_discounts.manage',
      'customer_referrals.manage',
      'beauty.overview.view',
      'beauty.services.view',
      'beauty.gallery.manage',
      'beauty.offers.manage',
      'beauty.reviews.manage',
      ...MARKETING_PERMISSION_KEYS,
    ],
  },
  'POS Cashier': {
    name: 'POS Cashier',
    description: 'Showroom counter billing, cashier shift sessions, showroom exchange and receipt printing.',
    allowedModules: ['overview', 'beauty-parlour', 'sales-pos', 'orders', 'products', 'notifications'],
    allowedActions: ['view', 'create'],
    granularPermissions: [
      'view_website',
      'orders.approve',
      'preorders.create',
      'exchange.view',
      'exchange.create',
      'beauty.bookings.view',
      'beauty.bookings.create',
      'beauty.bookings.checkin',
      'beauty.bookings.complete',
      'beauty.bookings.payment',
      'beauty.calendar.view',
    ],
  },
  'Support Agent': {
    name: 'Support Agent',
    description: 'Customer service desk, CRM notes, reviews, order tracking, and exchange assistance.',
    allowedModules: ['overview', 'beauty-parlour', 'orders', 'customers', 'notifications'],
    allowedActions: ['view', 'create', 'edit'],
    granularPermissions: [
      'view_website',
      'customers.view',
      'customer_360.view',
      'customer_notes.view',
      'customer_notes.create',
      'customer_notes.edit',
      'customer_reviews.manage',
      'customer_fraud.view',
      'exchange.view',
      'exchange.create',
      'beauty.bookings.view',
      'beauty.bookings.confirm',
      'beauty.bookings.reschedule',
      'beauty.calendar.view',
      'beauty.reviews.manage',
    ],
  },
  'Support Staff': {
    name: 'Support Staff',
    description: 'Customer profiles, notes, exchange requests and order tracking assistance.',
    allowedModules: ['overview', 'beauty-parlour', 'orders', 'customers', 'notifications'],
    allowedActions: ['view', 'create', 'edit'],
    granularPermissions: [
      'view_website',
      'customers.view',
      'customer_360.view',
      'customer_notes.view',
      'customer_notes.create',
      'customer_notes.edit',
      'customer_reviews.manage',
      'customer_fraud.view',
      'exchange.view',
      'exchange.create',
      'beauty.bookings.view',
      'beauty.bookings.confirm',
      'beauty.bookings.reschedule',
      'beauty.calendar.view',
      'beauty.reviews.manage',
    ],
  },
  'Custom Role': {
    name: 'Custom Role',
    description: 'Custom defined role with restricted read-only permissions.',
    allowedModules: ['overview', 'orders', 'products', 'notifications'],
    allowedActions: ['view'],
    granularPermissions: ['view_website'],
    isCustom: true,
  },
};

const CUSTOM_OVERRIDES_KEY = 'alvina_role_permissions_overrides_v1';

const ROLE_ALIASES: Record<string, UserRole> = {
  'Showroom Staff': 'POS Cashier',
  'Sales Executive': 'POS Cashier',
  'Delivery Staff': 'Courier Operator',
  'Staff': 'Support Staff',
  'General Staff': 'Support Staff',
  'Order Staff': 'Order Manager',
  'Technical Staff': 'Manager',
  'Accounts Manager': 'Accountant',
  'Inventory & Stock Manager': 'Inventory Manager',
  'Product Manager': 'Inventory Manager',
  'Delivery & Courier Manager': 'Courier Operator',
  'Customer Support Executive': 'Support Agent',
  'Marketing & Growth': 'Marketing Manager',
};

export class PermissionService {
  public normalizeRole(userRole: UserRole | string): UserRole {
    if (userRole in SYSTEM_ROLES) return userRole as UserRole;
    if (userRole in ROLE_ALIASES) return ROLE_ALIASES[userRole];
    return 'Support Staff';
  }

  private getOverrides(): Partial<Record<UserRole, GranularPermission[]>> {
    try {
      const raw = localStorage.getItem(CUSTOM_OVERRIDES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  hydrateOverridesFromServer(overrides?: Partial<Record<UserRole, GranularPermission[]>>, pageOverrides?: Partial<Record<UserRole, string[]>>): void {
    try {
      if (overrides && typeof overrides === 'object') {
        localStorage.setItem(CUSTOM_OVERRIDES_KEY, JSON.stringify(overrides));
      }
      if (pageOverrides && typeof pageOverrides === 'object') {
        localStorage.setItem('alvina_role_page_overrides_v1', JSON.stringify(pageOverrides));
      }
    } catch {
      // ignore storage errors
    }
  }

  getAllOverridesSnapshot(): {
    granularOverrides: Partial<Record<UserRole, GranularPermission[]>>;
    pageOverrides: Partial<Record<UserRole, string[]>>;
  } {
    return {
      granularOverrides: this.getOverrides(),
      pageOverrides: this.getRolePageOverrides(),
    };
  }

  saveRoleGranularPermissions(role: UserRole, permissions: GranularPermission[]): void {
    try {
      const overrides = this.getOverrides();
      const safePerms =
        role === 'Super Admin' ? permissions : permissions.filter((p) => p !== 'custom_code_access');
      overrides[role] = safePerms;
      localStorage.setItem(CUSTOM_OVERRIDES_KEY, JSON.stringify(overrides));
    } catch {
      // ignore storage errors
    }
  }

  toggleRoleGranularPermission(role: UserRole, permission: GranularPermission): GranularPermission[] {
    const current = this.getGranularPermissions(role);
    const next = current.includes(permission)
      ? current.filter((p) => p !== permission)
      : [...current, permission];
    this.saveRoleGranularPermissions(role, next);
    return next;
  }

  resetRoleGranularPermissions(role: UserRole): void {
    try {
      const overrides = this.getOverrides();
      delete overrides[role];
      localStorage.setItem(CUSTOM_OVERRIDES_KEY, JSON.stringify(overrides));
    } catch {
      // ignore storage errors
    }
  }

  getGranularPermissions(userRole: UserRole | string, staffGrantedPermissions?: string[]): GranularPermission[] {
    const overrides = this.getOverrides();
    const roleKey = this.normalizeRole(userRole);
    const base = overrides[roleKey] ? overrides[roleKey]! : SYSTEM_ROLES[roleKey].granularPermissions;
    if (Array.isArray(staffGrantedPermissions) && staffGrantedPermissions.length > 0) {
      return Array.from(new Set([...base, ...(staffGrantedPermissions as GranularPermission[])]));
    }
    return base;
  }

  hasPermission(
    userRole: UserRole | string,
    permission: GranularPermission,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Super Admin' || userRole === 'Founder') return true;
    if (permission === 'custom_code_access') {
      return false;
    }
    const perms = this.getGranularPermissions(userRole, staffGrantedPermissions);
    if (perms.includes(permission)) return true;
    // Legacy umbrella backwards compatibility for non-destructive read/edit CRM actions
    if (
      (permission === 'customers.view' ||
        permission === 'customer_360.view' ||
        permission === 'customer_notes.view' ||
        permission === 'customer_fraud.view') &&
      perms.includes('customers.manage')
    ) {
      return true;
    }
    // Landing Pages permission umbrella & legacy compatibility
    if (
      (permission === 'landing_pages.view' ||
        permission === 'landing_pages.analytics.view' ||
        permission === 'landing_pages.campaigns.manage') &&
      (perms.includes('manage_landing_pages') || perms.includes('landing_pages.view'))
    ) {
      return true;
    }
    if (permission === 'landing_pages.create' && perms.includes('create_landing_pages')) return true;
    if (
      (permission === 'landing_pages.edit' ||
        permission === 'landing_pages.builder.use' ||
        permission === 'landing_pages.import' ||
        permission === 'landing_pages.archive') &&
      perms.includes('edit_landing_pages')
    ) {
      return true;
    }
    if (permission === 'landing_pages.publish' && perms.includes('publish_landing_pages')) return true;
    if (permission === 'landing_pages.templates.manage' && perms.includes('manage_templates')) return true;
    if (permission === 'landing_pages.seo.manage' && (perms.includes('manage_seo') || perms.includes('edit_landing_pages'))) {
      return true;
    }
    if (permission === 'publish_landing_pages' && perms.includes('landing_pages.publish')) return true;
    if (permission === 'create_landing_pages' && perms.includes('landing_pages.create')) return true;
    if (permission === 'edit_landing_pages' && perms.includes('landing_pages.edit')) return true;
    if (permission === 'manage_landing_pages' && perms.includes('landing_pages.view')) return true;
    if (permission === 'manage_templates' && perms.includes('landing_pages.templates.manage')) return true;
    return false;
  }

  hasLandingPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const canonical = resolveCanonicalPageId(pageId);
    const map: Record<string, GranularPermission[]> = {
      landing_overview: ['landing_pages.view', 'manage_landing_pages'],
      all_landing_pages: ['landing_pages.view', 'manage_landing_pages', 'landing_pages.create', 'landing_pages.edit', 'landing_pages.templates.manage', 'landing_pages.builder.use', 'landing_pages.import'],
      create_landing_page: ['landing_pages.create', 'create_landing_pages'],
      import_landing_page: ['landing_pages.import', 'edit_landing_pages', 'create_landing_pages'],
      landing_templates: ['landing_pages.templates.manage', 'manage_templates', 'landing_pages.view'],
      visual_builder: ['landing_pages.builder.use', 'edit_landing_pages'],
      landing_forms_leads: ['landing_pages.forms.manage', 'landing_pages.view', 'manage_landing_pages'],
      landing_forms: ['landing_pages.forms.manage', 'landing_pages.view', 'manage_landing_pages'],
      landing_leads: ['landing_pages.forms.manage', 'landing_pages.view', 'manage_landing_pages'],
      landing_analytics: ['landing_pages.analytics.view', 'landing_pages.ab_testing.manage', 'landing_pages.view', 'manage_landing_pages'],
    };
    const required = map[canonical] || map[pageId];
    if (!required) return this.hasPermission(userRole, 'landing_pages.view', staffGrantedPermissions);
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasCrmPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const canonical = resolveCanonicalPageId(pageId);
    const map: Record<string, GranularPermission[]> = {
      all_customers: ['customers.view', 'customers.manage'],
      add_customer: ['customers.create', 'customers.manage'],
      customer_groups: ['customer_groups.manage', 'customers.manage'],
      customer_segments: ['customer_segments.manage', 'customers.manage'],
      customer_360: ['customer_360.view', 'customers.view', 'customers.manage'],
      customer_notes: ['customer_notes.view', 'customers.manage'],
      purchase_history: ['customers.view', 'customer_360.view', 'customers.manage'],
      customer_reviews: ['customer_reviews.manage', 'customers.manage'],
      customer_discounts: ['customer_discounts.manage', 'customers.manage'],
      referral_management: ['customer_referrals.manage', 'customers.manage'],
      customer_import: ['customers.import', 'customers.manage'],
      fraud_checker: ['customer_fraud.view', 'customer_fraud.manage', 'customers.manage'],
    };
    const required = map[canonical];
    if (!required) return this.hasPermission(userRole, 'customers.view', staffGrantedPermissions);
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasMarketingPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const canonical = resolveCanonicalPageId(pageId);
    const map: Record<string, GranularPermission[]> = {
      marketing_dashboard: ['marketing.view'],
      discount_campaigns: ['marketing.campaigns.manage', 'marketing.view'],
      promo_codes_coupons: ['marketing.coupons.manage', 'marketing.view'],
      marketing_automations: ['marketing.automations.manage', 'marketing.view'],
      marketing_audiences: ['marketing.audiences.manage', 'marketing.view'],
      marketing_newsletter: ['marketing.email.manage', 'marketing.view'],
      marketing_referrals: ['marketing.referrals.manage', 'marketing.view'],
      marketing_forms: ['marketing.forms.manage', 'marketing.view'],
      marketing_channels: ['marketing.channels.manage', 'marketing.view'],
      marketing_analytics: ['marketing.analytics.view', 'marketing.view'],
      marketing_calendar: ['marketing.calendar.manage', 'marketing.view'],
      marketing_reports: ['marketing.reports.export', 'marketing.view'],
    };
    const required = map[canonical];
    if (!required) return this.hasPermission(userRole, 'marketing.view', staffGrantedPermissions);
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasBeautyPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const canonical = resolveCanonicalPageId(pageId);
    const map: Record<string, GranularPermission[]> = {
      beauty_dashboard: ['beauty.dashboard.view', 'beauty.overview.view', 'beauty.reports.view', 'beauty.bookings.manage'],
      beauty_overview: ['beauty.dashboard.view', 'beauty.overview.view', 'beauty.reports.view', 'beauty.bookings.view'],
      beauty_bookings: ['beauty.bookings.manage', 'beauty.bookings.confirm', 'beauty.bookings.cancel', 'beauty.bookings.view', 'beauty.bookings.create'],
      beauty_calendar: ['beauty.bookings.manage', 'beauty.calendar.view', 'beauty.calendar.manage_slots', 'beauty.bookings.view'],
      beauty_services: ['beauty.services.manage', 'beauty.services.view', 'beauty.services.create', 'beauty.services.edit', 'beauty.categories.manage'],
      beauty_categories: ['beauty.services.manage', 'beauty.categories.manage', 'beauty.services.view'],
      beauty_artists: ['beauty.artists.manage', 'beauty.staff.view', 'beauty.staff.manage'],
      beauty_staff: ['beauty.artists.manage', 'beauty.staff.view', 'beauty.staff.manage'],
      beauty_customers: ['beauty.customers.view', 'customers.view', 'customers.manage'],
      beauty_packages: ['beauty.packages.manage', 'beauty.services.manage', 'beauty.services.view'],
      beauty_billing: ['beauty.invoices.create', 'beauty.payments.collect', 'beauty.refunds.process', 'beauty.bookings.payment'],
      beauty_inventory: ['beauty.inventory.manage', 'beauty.stock.adjust', 'products.manage'],
      beauty_management: ['beauty.gallery.manage', 'beauty.reports.view', 'beauty.settings.manage', 'beauty.offers.manage'],
      beauty_facility_care: ['beauty.facility_care.manage'],
      beauty_branches: ['beauty.settings.manage', 'beauty.branches.view', 'beauty.branches.manage'],
      beauty_reviews: ['beauty.customers.view', 'beauty.reviews.manage'],
      beauty_gallery_offers: ['beauty.gallery.manage', 'beauty.offers.manage'],
      beauty_settings: ['beauty.settings.manage'],
    };
    const required = map[canonical] || map[pageId];
    if (!required) return this.hasPermission(userRole, 'beauty.dashboard.view', staffGrantedPermissions);
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasExchangePermission(
    userRole: UserRole | string,
    permission: typeof EXCHANGE_PERMISSION_KEYS[number],
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Super Admin') return true;
    return this.hasPermission(userRole, permission, staffGrantedPermissions);
  }

  hasIntegrationPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const canonical = resolveCanonicalPageId(pageId);
    const map: Record<string, GranularPermission[]> = {
      integration_management: ['integrations.view', 'integrations.connections.manage'],
      integration_connections: ['integrations.connections.manage', 'integrations.view'],
      website_connect: ['integrations.website.manage', 'integrations.diagnostics.run'],
      store_sync: ['integrations.sync.manage', 'integrations.logs.view'],
      tracking_analytics: ['integrations.tracking.manage', 'integrations.view'],
      order_security: [
        'integrations.security.manage',
        'integrations.fraud.manage',
        'integrations.otp.manage',
        'integrations.rules.manage',
        'integrations.blocklists.manage',
        'integrations.reviews.approve',
      ],
      api_management: [
        'integrations.tokens.manage',
        'integrations.keys.manage',
        'integrations.webhooks.manage',
        'integrations.endpoints.manage',
        'integrations.logs.view',
        'integrations.errors.view',
      ],
      api_docs: ['integrations.view', 'integrations.diagnostics.run', 'integrations.endpoints.manage'],
    };
    const required = map[canonical];
    if (!required) return this.hasPermission(userRole, 'integrations.view', staffGrantedPermissions);
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasSettingsPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const canonical = resolveCanonicalPageId(pageId);
    const map: Record<string, GranularPermission[]> = {
      general_settings: ['settings.general.manage', 'settings.access'],
      settings_website: ['settings.website.manage', 'settings.access'],
      order_settings: ['settings.orders.manage', 'settings.access'],
      delivery_settings: ['settings.delivery.manage', 'settings.access'],
      payment_settings: ['settings.payments.manage', 'settings.access'],
      business_profile: ['settings.business.manage', 'settings.access'],
      notification_settings: ['settings.notifications.manage', 'settings.access'],
      backup_recovery: ['settings.backup.create', 'settings.backup.restore', 'settings.access'],
      authentication_security: ['settings.security.manage', 'settings.access'],
      system_health: ['settings.system.manage', 'settings.access'],
    };
    const required = map[canonical];
    if (!required) return this.hasPermission(userRole, 'settings.access', staffGrantedPermissions);
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasCustomDressPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const map: Record<string, GranularPermission[]> = {
      cdp_order_book: ['cdp.orders.view', 'cdp.orders.create', 'cdp.orders.edit'],
      cdp_design_catalog: ['cdp.designs.manage', 'cdp.orders.view'],
      cdp_production: ['cdp.production.assign_karigor', 'cdp.production.send_work', 'cdp.production.receive_work'],
      cdp_karigors: ['cdp.karigor.payments.view', 'cdp.karigor.payments.record', 'cdp.production.assign_karigor'],
      cdp_tailoring: ['cdp.tailoring.assign', 'cdp.tailoring.send', 'cdp.tailoring.receive'],
      cdp_tailors: ['cdp.tailor.payments.view', 'cdp.tailor.payments.record', 'cdp.tailoring.assign'],
      cdp_quality_check: ['cdp.qc.perform', 'cdp.qc.approve'],
      cdp_ready_to_ship: ['cdp.courier.book', 'cdp.billing.generate', 'cdp.orders.view'],
      cdp_customer_lookup: ['cdp.customer.address.manage', 'customers.view', 'cdp.orders.view'],
      cdp_automatic_billing: ['cdp.billing.generate', 'cdp.billing.edit_draft'],
      cdp_production_costs: ['cdp.costs.view'],
      cdp_reports: ['cdp.reports.view'],
      cdp_settings: ['cdp.settings.manage'],
    };
    const required = map[pageId] || ['cdp.orders.view'];
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  hasSheetManagementPagePermission(
    userRole: UserRole | string,
    pageId: string,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const map: Record<string, GranularPermission[]> = {
      sm_dashboard: ['sm.sheets.view', 'cdp.orders.view'],
      sm_all_sheets: ['sm.sheets.view', 'cdp.orders.view'],
      sm_workspace: ['sm.sheets.view', 'sm.sheets.edit', 'sm.sheets.add', 'cdp.orders.view'],
      sm_karigors: ['cdp.karigor.payments.view', 'cdp.karigor.payments.record', 'cdp.production.assign_karigor'],
      sm_tailors: ['cdp.tailor.payments.view', 'cdp.tailor.payments.record', 'cdp.tailoring.assign'],
      sm_google_accounts: ['sm.google_accounts.manage'],
      sm_permissions: ['sm.permissions.manage'],
      sm_live_sync: ['sm.sync.manage', 'sm.sheets.view'],
      sm_sync_monitor: ['sm.sync.manage', 'sm.sheets.view'],
      sm_import_export: ['sm.sheets.import', 'sm.sheets.export', 'cdp.import.run'],
      sm_settings: ['sm.settings.manage', 'cdp.settings.manage'],
    };
    const required = map[pageId] || ['sm.sheets.view'];
    return required.some((perm) => this.hasPermission(userRole, perm, staffGrantedPermissions));
  }

  canAccessModule(userRole: UserRole | string, module: LegacyAppModule): boolean {
    if (userRole === 'Super Admin' || userRole === 'Founder') return true;
    const roleKey = this.normalizeRole(userRole);
    const roleDef = SYSTEM_ROLES[roleKey];
    if (module === 'marketing-website') {
      return (
        roleDef.allowedModules.includes('marketing') ||
        roleDef.allowedModules.includes('website') ||
        roleDef.allowedModules.includes('landing-pages')
      );
    }
    if (module === 'operations') {
      return roleDef.allowedModules.includes('hr-staff') || roleDef.allowedModules.includes('settings');
    }
    return roleDef.allowedModules.includes(module);
  }

  canAccessPage(userRole: UserRole | string, pageId: string, staffAllowedPages?: string[]): boolean {
    if (userRole === 'Super Admin' || userRole === 'Founder') return true;
    const canonicalTarget = resolveCanonicalPageId(pageId);
    const matchesAllowedList = (allowed: string[]) =>
      allowed.some((entry) => {
        if (entry === pageId || entry === canonicalTarget) return true;
        return resolveCanonicalPageId(entry) === canonicalTarget;
      });
    if (Array.isArray(staffAllowedPages) && staffAllowedPages.length > 0) {
      return matchesAllowedList(staffAllowedPages);
    }
    const pageOverrides = this.getRolePageOverrides();
    const roleKey = this.normalizeRole(userRole);
    if (pageOverrides[roleKey] && pageOverrides[roleKey]!.length > 0) {
      return matchesAllowedList(pageOverrides[roleKey]!);
    }
    return true;
  }

  private getRolePageOverrides(): Partial<Record<UserRole, string[]>> {
    try {
      const raw = localStorage.getItem('alvina_role_page_overrides_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  saveRolePageOverrides(role: UserRole, pageIds: string[]): void {
    try {
      const current = this.getRolePageOverrides();
      current[role] = pageIds;
      localStorage.setItem('alvina_role_page_overrides_v1', JSON.stringify(current));
    } catch {}
  }

  getRolePageOverridesFor(role: UserRole | string): string[] {
    const overrides = this.getRolePageOverrides();
    const roleKey = this.normalizeRole(role);
    return overrides[roleKey] || [];
  }

  canPerformAction(userRole: UserRole | string, action: PermissionAction): boolean {
    if (userRole === 'Super Admin' || userRole === 'Founder') return true;
    const roleKey = this.normalizeRole(userRole);
    const roleDef = SYSTEM_ROLES[roleKey];
    return roleDef.allowedActions.includes(action);
  }

  hasFinancePermission(
    userRole: UserRole | string,
    action: PermissionAction,
    staffGrantedPermissions?: string[]
  ): boolean {
    if (userRole === 'Founder' || userRole === 'Super Admin' || userRole === 'Admin') return true;
    const roleKey = this.normalizeRole(userRole);
    const hasPaymentsManage = this.hasPermission(userRole, 'payments.manage', staffGrantedPermissions);
    if (action === 'view') {
      return this.canAccessModule(userRole, 'payments') || hasPaymentsManage;
    }
    if (action === 'approve') {
      return roleKey === 'Accountant' || roleKey === 'Manager' || roleKey === 'HR Manager' || hasPaymentsManage;
    }
    return this.canPerformAction(userRole, action) || hasPaymentsManage;
  }

  getRoleDefinition(role: UserRole | string): RoleDefinition {
    const roleKey = this.normalizeRole(role);
    return SYSTEM_ROLES[roleKey];
  }
}

export const permissionService = new PermissionService();
