import { Language } from '../../types';

export type ToastMessageKey =
  | 'product_created'
  | 'product_updated'
  | 'product_deleted'
  | 'product_perm_denied'
  | 'order_created'
  | 'order_updated'
  | 'order_status_updated'
  | 'order_deleted_trash'
  | 'order_restored'
  | 'order_deleted_perm'
  | 'order_perm_denied'
  | 'category_saved'
  | 'category_deleted'
  | 'courier_saved'
  | 'courier_deleted'
  | 'settlement_saved'
  | 'expense_added'
  | 'reconciliation_updated'
  | 'website_saved'
  | 'website_removed'
  | 'landing_published'
  | 'landing_saved'
  | 'landing_deleted'
  | 'landing_publish_denied'
  | 'landing_delete_denied'
  | 'merchant_saved'
  | 'merchant_deleted'
  | 'referral_policy_saved'
  | 'referral_link_created'
  | 'referral_limit_reached'
  | 'referral_delivery_required'
  | 'referral_approved'
  | 'referral_rejected'
  | 'referral_balance_updated'
  | 'homepage_sections_saved'
  | 'review_approved'
  | 'review_rejected'
  | 'review_replied'
  | 'backup_downloaded'
  | 'backup_restored'
  | 'backup_invalid'
  | 'csv_exported'
  | 'config_saved'
  | 'coupon_saved'
  | 'approval_updated'
  | 'credentials_updated'
  | 'theme_updated'
  | 'token_name_required'
  | 'token_created'
  | 'token_status_changed'
  | 'token_copied'
  | 'staff_saved'
  | 'staff_deleted'
  | 'staff_superadmin_locked'
  | 'exchange_save_failed'
  | 'exchange_status_updated'
  | 'exchange_status_locked'
  | 'exchange_receive_failed'
  | 'exchange_inspection_failed'
  | 'exchange_policy_saved'
  | 'exchange_policy_failed'
  | 'return_removed'
  | 'campaign_saved'
  | 'pixel_saved'
  | 'pixel_removed'
  | 'document_saved'
  | 'template_saved'
  | 'validation_required_fields'
  | 'cart_added'
  | 'cart_removed'
  | 'cart_empty'
  | 'coupon_applied'
  | 'coupon_invalid'
  | 'checkout_fields_required'
  | 'checkout_terms_required'
  | 'storefront_order_placed'
  | 'newsletter_subscribed'
  | 'newsletter_invalid_email'
  | 'wishlist_added'
  | 'wishlist_removed'
  | 'low_stock_warning'
  | 'customer_updated'
  | 'permissions_updated'
  | 'order_delivered_locked'
  | 'order_purged'
  | 'preorder_created'
  | 'stock_transferred'
  | 'stock_adjusted'
  | 'note_saved'
  | 'group_saved'
  | 'bank_saved'
  | 'attendance_saved'
  | 'leave_saved'
  | 'import_completed'
  | 'store_switched';

type Params = Record<string, string | number | undefined>;

const DICTIONARY: Record<ToastMessageKey, { en: (p?: Params) => string; bn: (p?: Params) => string }> = {
  product_created: {
    en: (p) => `Product "${p?.name ?? ''}" added to catalog.`,
    bn: (p) => `নতুন প্রোডাক্ট "${p?.name ?? ''}" সফলভাবে যুক্ত হয়েছে।`,
  },
  product_updated: {
    en: (p) => `Product "${p?.name ?? ''}" updated and synced.`,
    bn: (p) => `প্রোডাক্ট "${p?.name ?? ''}" আপডেট ও সিঙ্ক করা হয়েছে।`,
  },
  product_deleted: {
    en: () => 'Product deleted.',
    bn: () => 'প্রোডাক্ট ডিলিট করা হয়েছে।',
  },
  product_perm_denied: {
    en: (p) => `Role "${p?.role ?? ''}" does not have permission for this product action.`,
    bn: (p) => `আপনার রোল (${p?.role ?? ''}) এই প্রোডাক্ট অ্যাকশনের অনুমতি পায়নি।`,
  },
  order_created: {
    en: (p) => `Order #${p?.id ?? ''} created and inventory updated.`,
    bn: (p) => `নতুন অর্ডার #${p?.id ?? ''} তৈরি ও ইনভেন্টরি আপডেট হয়েছে।`,
  },
  order_updated: {
    en: (p) => `Order #${p?.id ?? ''} updated successfully.`,
    bn: (p) => `অর্ডার #${p?.id ?? ''} সফলভাবে আপডেট হয়েছে।`,
  },
  order_status_updated: {
    en: (p) => `Order #${p?.id ?? ''} status changed to "${p?.status ?? ''}".`,
    bn: (p) => `অর্ডার #${p?.id ?? ''} স্ট্যাটাস "${p?.status ?? ''}" এ আপডেট হয়েছে।`,
  },
  order_deleted_trash: {
    en: (p) => `Order #${p?.id ?? ''} moved to 30-day trash.`,
    bn: (p) => `অর্ডার #${p?.id ?? ''} ৩০ দিনের ট্র্যাশে সরানো হয়েছে।`,
  },
  order_restored: {
    en: (p) => `Order #${p?.id ?? ''} restored.`,
    bn: (p) => `অর্ডার #${p?.id ?? ''} সফলভাবে রিস্টোর হয়েছে।`,
  },
  order_deleted_perm: {
    en: (p) => `Order #${p?.id ?? ''} permanently deleted.`,
    bn: (p) => `অর্ডার #${p?.id ?? ''} স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
  },
  order_perm_denied: {
    en: (p) => `Role "${p?.role ?? ''}" cannot perform this order action.`,
    bn: (p) => `আপনার রোল (${p?.role ?? ''}) এই অর্ডার অ্যাকশনের অনুমতি রাখে না।`,
  },
  category_saved: {
    en: (p) => `Category "${p?.name ?? ''}" saved.`,
    bn: (p) => `ক্যাটাগরি "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  category_deleted: {
    en: () => 'Category removed.',
    bn: () => 'ক্যাটাগরি মোছা হয়েছে।',
  },
  courier_saved: {
    en: (p) => `Courier "${p?.name ?? ''}" saved.`,
    bn: (p) => `কুরিয়ার সার্ভিস "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  courier_deleted: {
    en: () => 'Courier removed.',
    bn: () => 'কুরিয়ার সার্ভিস মুছে ফেলা হয়েছে।',
  },
  settlement_saved: {
    en: () => 'COD settlement record saved.',
    bn: () => 'সিওডি উত্তোলন রেকর্ড সংরক্ষিত হয়েছে।',
  },
  expense_added: {
    en: (p) => `Expense of ৳${p?.amount ?? 0} recorded.`,
    bn: (p) => `খরচ রেকর্ড ৳${p?.amount ?? 0} যুক্ত হয়েছে।`,
  },
  reconciliation_updated: {
    en: () => 'Bank reconciliation statement updated.',
    bn: () => 'ব্যাংক সমন্বয় স্টেটমেন্ট আপডেট হয়েছে।',
  },
  website_saved: {
    en: (p) => `Storefront "${p?.name ?? ''}" saved.`,
    bn: (p) => `অনলাইন স্টোর "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  website_removed: {
    en: () => 'Storefront removed.',
    bn: () => 'ওয়েবসাইট সরানো হয়েছে।',
  },
  landing_published: {
    en: (p) => `Landing page "${p?.name ?? ''}" published.`,
    bn: (p) => `ল্যান্ডিং পেজ "${p?.name ?? ''}" পাবলিশ হয়েছে।`,
  },
  landing_saved: {
    en: (p) => `Landing page "${p?.name ?? ''}" saved (${p?.status ?? 'Draft'}).`,
    bn: (p) => `ল্যান্ডিং পেজ "${p?.name ?? ''}" সংরক্ষিত হয়েছে (${p?.status ?? 'Draft'})।`,
  },
  landing_deleted: {
    en: () => 'Landing page deleted.',
    bn: () => 'ল্যান্ডিং পেজ মোছা হয়েছে।',
  },
  landing_publish_denied: {
    en: (p) => `Role "${p?.role ?? ''}" cannot publish landing pages. Save as Draft.`,
    bn: (p) => `আপনার রোল (${p?.role ?? ''}) ল্যান্ডিং পেজ পাবলিশ করার অনুমতি রাখে না। Draft হিসেবে সংরক্ষণ করুন।`,
  },
  landing_delete_denied: {
    en: (p) => `Role "${p?.role ?? ''}" cannot delete landing pages.`,
    bn: (p) => `আপনার রোল (${p?.role ?? ''}) ল্যান্ডিং পেজ ডিলিট করার অনুমতি রাখে না।`,
  },
  merchant_saved: {
    en: (p) => `Outlet "${p?.name ?? ''}" saved.`,
    bn: (p) => `আউটলেট "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  merchant_deleted: {
    en: () => 'Outlet removed.',
    bn: () => 'আউটলেট মুছে ফেলা হয়েছে।',
  },
  referral_policy_saved: {
    en: () => 'Referral campaign policy saved.',
    bn: () => 'রেফারেল ক্যাম্পেইন পলিসি সংরক্ষিত হয়েছে।',
  },
  referral_link_created: {
    en: () => 'Unique referral link generated.',
    bn: () => 'ইউনিক রেফারেল লিংক তৈরি হয়েছে।',
  },
  referral_limit_reached: {
    en: () => 'Monthly cap of 5 referrals reached for this customer.',
    bn: () => 'এই গ্রাহকের মাসিক সর্বোচ্চ ৫টি রেফারেল সীমা পূর্ণ হয়েছে।',
  },
  referral_delivery_required: {
    en: () => 'Reward unlocks only after the order is Delivered.',
    bn: () => 'অর্ডার ডেলিভারি হওয়ার পরেই কেবল রিওয়ার্ড অনুমোদনযোগ্য।',
  },
  referral_approved: {
    en: () => 'Referral reward approved.',
    bn: () => 'রেফারেল রিওয়ার্ড অনুমোদন হয়েছে।',
  },
  referral_rejected: {
    en: () => 'Referral reward rejected.',
    bn: () => 'রেফারেল রিওয়ার্ড বাতিল করা হয়েছে।',
  },
  referral_balance_updated: {
    en: () => 'Referrer discount balance updated.',
    bn: () => 'রেফারার ডিসকাউন্ট ব্যালেন্স আপডেট করা হয়েছে।',
  },
  homepage_sections_saved: {
    en: () => 'Homepage section layout saved.',
    bn: () => 'হোমপেজ সেকশন কনফিগারেশন সংরক্ষিত হয়েছে।',
  },
  review_approved: {
    en: () => 'Customer review approved for storefront.',
    bn: () => 'কাস্টমার রিভিউ ওয়েবসাইটে প্রকাশের জন্য অনুমোদিত হয়েছে।',
  },
  review_rejected: {
    en: () => 'Customer review rejected.',
    bn: () => 'কাস্টমার রিভিউ বাতিল করা হয়েছে।',
  },
  review_replied: {
    en: () => 'Review reply saved.',
    bn: () => 'রিভিউ রিপ্লাই সংরক্ষিত হয়েছে।',
  },
  backup_downloaded: {
    en: () => 'Full JSON backup downloaded.',
    bn: () => 'সম্পূর্ণ ব্যাকআপ JSON ডাউনলোড হয়েছে।',
  },
  backup_restored: {
    en: () => 'System backup restored successfully.',
    bn: () => 'সিস্টেম ব্যাকআপ সফলভাবে রিস্টোর হয়েছে।',
  },
  backup_invalid: {
    en: () => 'Invalid JSON backup file.',
    bn: () => 'অবৈধ JSON ব্যাকআপ ফাইল।',
  },
  csv_exported: {
    en: () => 'Orders exported to CSV.',
    bn: () => 'অর্ডার CSV এক্সপোর্ট সফল হয়েছে।',
  },
  config_saved: {
    en: () => 'Configuration saved.',
    bn: () => 'কনফিগারেশন সংরক্ষিত হয়েছে।',
  },
  coupon_saved: {
    en: () => 'Coupon saved.',
    bn: () => 'কুপন সংরক্ষিত হয়েছে।',
  },
  approval_updated: {
    en: (p) => `Approval #${p?.id ?? ''} ${p?.status ?? ''}.`,
    bn: (p) => `অ্যাপ্রুভাল #${p?.id ?? ''} (${p?.status ?? ''}) আপডেট হয়েছে।`,
  },
  credentials_updated: {
    en: () => 'Admin credentials updated.',
    bn: () => 'লগইন ক্রেডেনশিয়াল আপডেট করা হয়েছে।',
  },
  theme_updated: {
    en: () => 'Admin theme updated.',
    bn: () => 'ড্যাশবোর্ড থিম কনফিগারেশন সংরক্ষিত হয়েছে।',
  },
  token_name_required: {
    en: () => 'Please provide a token name.',
    bn: () => 'অনুগ্রহ করে টোকেনের নাম লিখুন।',
  },
  token_created: {
    en: () => 'Bearer API token generated.',
    bn: () => 'নতুন Bearer API টোকেন তৈরি হয়েছে।',
  },
  token_status_changed: {
    en: (p) => `Token "${p?.name ?? ''}" marked ${p?.status ?? ''}.`,
    bn: (p) => `টোকেন "${p?.name ?? ''}" এখন ${p?.status ?? ''}।`,
  },
  token_copied: {
    en: () => 'API token copied to clipboard.',
    bn: () => 'API টোকেন ক্লিপবোর্ডে কপি হয়েছে।',
  },
  staff_saved: {
    en: (p) => `Staff "${p?.name ?? ''}" saved.`,
    bn: (p) => `স্টাফ "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  staff_deleted: {
    en: () => 'Staff member deleted.',
    bn: () => 'স্টাফ সদস্য ডিলিট করা হয়েছে।',
  },
  staff_superadmin_locked: {
    en: () => 'Super Admin account cannot be deleted.',
    bn: () => 'সুপার অ্যাডমিন অ্যাকাউন্ট ডিলিট করা যাবে না।',
  },
  exchange_save_failed: {
    en: () => 'Failed to save exchange record.',
    bn: () => 'এক্সচেঞ্জ সংরক্ষণ ব্যর্থ হয়েছে।',
  },
  exchange_status_updated: {
    en: (p) => `Exchange status updated to "${p?.status ?? ''}".`,
    bn: (p) => `এক্সচেঞ্জ স্ট্যাটাস "${p?.status ?? ''}" এ আপডেট হয়েছে।`,
  },
  exchange_status_locked: {
    en: () => 'Delivery status is locked until the returned item is received and accepted.',
    bn: () => 'ফেরত পণ্য রিসিভ ও গ্রহণ না করা পর্যন্ত ডেলিভারি স্ট্যাটাস লক থাকবে।',
  },
  exchange_receive_failed: {
    en: () => 'Failed to accept returned product.',
    bn: () => 'ফেরত পণ্য গ্রহণ করা যায়নি।',
  },
  exchange_inspection_failed: {
    en: () => 'Inspection update failed.',
    bn: () => 'ইনস্পেকশন আপডেট ব্যর্থ হয়েছে।',
  },
  exchange_policy_saved: {
    en: () => 'Exchange policy and limits saved.',
    bn: () => 'এক্সচেঞ্জ পলিসি ও সীমা সংরক্ষিত হয়েছে।',
  },
  exchange_policy_failed: {
    en: () => 'Failed to save exchange policy.',
    bn: () => 'এক্সচেঞ্জ পলিসি সংরক্ষণ ব্যর্থ হয়েছে।',
  },
  return_removed: {
    en: () => 'Return record removed.',
    bn: () => 'রিটার্ন রেকর্ড মুছে ফেলা হয়েছে।',
  },
  campaign_saved: {
    en: (p) => `Campaign "${p?.name ?? ''}" saved.`,
    bn: (p) => `ক্যাম্পেইন "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  pixel_saved: {
    en: (p) => `Tracking pixel (${p?.platform ?? ''}) saved.`,
    bn: (p) => `ট্র্যাকিং পিক্সেল (${p?.platform ?? ''}) সংরক্ষিত হয়েছে।`,
  },
  pixel_removed: {
    en: () => 'Tracking pixel removed.',
    bn: () => 'পিক্সেল মুছে ফেলা হয়েছে।',
  },
  document_saved: {
    en: (p) => `Document "${p?.title ?? ''}" saved.`,
    bn: (p) => `ডকুমেন্ট "${p?.title ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  template_saved: {
    en: (p) => `Template "${p?.name ?? ''}" saved.`,
    bn: (p) => `টেমপ্লেট "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  validation_required_fields: {
    en: () => 'Please fill in all required fields.',
    bn: () => 'অনুগ্রহ করে সকল আবশ্যক তথ্য পূরণ করুন।',
  },
  cart_added: {
    en: (p) => `"${p?.name ?? 'Item'}" added to cart.`,
    bn: (p) => `"${p?.name ?? 'পণ্য'}" কার্টে যোগ করা হয়েছে।`,
  },
  cart_removed: {
    en: (p) => `"${p?.name ?? 'Item'}" removed from cart.`,
    bn: (p) => `"${p?.name ?? 'পণ্য'}" কার্ট থেকে সরানো হয়েছে।`,
  },
  cart_empty: {
    en: () => 'Please add at least one item to your cart.',
    bn: () => 'কার্টে অন্তত একটি পণ্য যোগ করুন।',
  },
  coupon_applied: {
    en: (p) => `Coupon "${p?.code ?? ''}" applied.`,
    bn: (p) => `কুপন "${p?.code ?? ''}" সফলভাবে যুক্ত হয়েছে।`,
  },
  coupon_invalid: {
    en: () => 'Coupon code is invalid or expired.',
    bn: () => 'কুপন কোডটি সঠিক নয় বা মেয়াদোত্তীর্ণ।',
  },
  checkout_fields_required: {
    en: () => 'Please enter valid name, phone number, and delivery address.',
    bn: () => 'সঠিক কাস্টমার নাম, মোবাইল নম্বর এবং ডেলিভারি ঠিকানা দিন।',
  },
  checkout_terms_required: {
    en: () => 'Please agree to the terms and conditions.',
    bn: () => 'অর্ডার কনফার্ম করতে শর্তাবলীতে সম্মতি দিন।',
  },
  storefront_order_placed: {
    en: (p) => `Order #${p?.orderNumber ?? ''} confirmed!`,
    bn: (p) => `আপনার অর্ডার #${p?.orderNumber ?? ''} সফলভাবে কনফার্ম হয়েছে!`,
  },
  newsletter_subscribed: {
    en: () => 'Subscribed to newsletter updates.',
    bn: () => 'নিউজলেটারে সফলভাবে সাবস্ক্রাইব করা হয়েছে।',
  },
  newsletter_invalid_email: {
    en: () => 'Please enter a valid email address.',
    bn: () => 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন।',
  },
  wishlist_added: {
    en: (p) => `"${p?.name ?? 'Item'}" saved to wishlist.`,
    bn: (p) => `"${p?.name ?? 'পণ্য'}" উইশলিস্টে সংরক্ষিত হয়েছে।`,
  },
  wishlist_removed: {
    en: (p) => `"${p?.name ?? 'Item'}" removed from wishlist.`,
    bn: (p) => `"${p?.name ?? 'পণ্য'}" উইশলিস্ট থেকে সরানো হয়েছে।`,
  },
  low_stock_warning: {
    en: (p) => `Stock quantity is low for "${p?.name ?? 'product'}" (${p?.stock ?? 0} left).`,
    bn: (p) => `"${p?.name ?? 'পণ্য'}" এর স্টক কম রয়েছে (বাকি ${p?.stock ?? 0} টি)।`,
  },
  customer_updated: {
    en: (p) => `Customer "${p?.name ?? ''}" updated successfully.`,
    bn: (p) => `গ্রাহক "${p?.name ?? ''}" সফলভাবে আপডেট হয়েছে।`,
  },
  permissions_updated: {
    en: () => 'Role permissions updated successfully.',
    bn: () => 'রোল পারমিশন সফলভাবে আপডেট হয়েছে।',
  },
  order_delivered_locked: {
    en: () => 'Delivered orders can only be modified or deleted by Super Admin.',
    bn: () => 'ডেলিভার্ড অর্ডার শুধুমাত্র সুপার এডমিন পরিবর্তন বা ডিলিট করতে পারবেন।',
  },
  order_purged: {
    en: (p) => `Order #${p?.id ?? ''} permanently purged.`,
    bn: (p) => `অর্ডার #${p?.id ?? ''} স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
  },
  preorder_created: {
    en: (p) => `Preorder "${p?.name ?? ''}" saved.`,
    bn: (p) => `প্রি-অর্ডার "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  stock_transferred: {
    en: (p) => `Stock transfer (${p?.qty ?? 0} units) completed.`,
    bn: (p) => `স্টক ট্রান্সফার (${p?.qty ?? 0} পিস) সম্পন্ন হয়েছে।`,
  },
  stock_adjusted: {
    en: () => 'Batch stock adjustment applied.',
    bn: () => 'স্টক এডজাস্টমেন্ট সফলভাবে সম্পন্ন হয়েছে।',
  },
  note_saved: {
    en: () => 'Customer note saved.',
    bn: () => 'কাস্টমার নোট সংরক্ষিত হয়েছে।',
  },
  group_saved: {
    en: (p) => `Customer group "${p?.name ?? ''}" saved.`,
    bn: (p) => `কাস্টমার গ্রুপ "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  bank_saved: {
    en: (p) => `Account "${p?.name ?? ''}" saved.`,
    bn: (p) => `অ্যাকাউন্ট "${p?.name ?? ''}" সংরক্ষিত হয়েছে।`,
  },
  attendance_saved: {
    en: () => 'Attendance entry updated.',
    bn: () => 'হাজিরা রেকর্ড আপডেট হয়েছে।',
  },
  leave_saved: {
    en: () => 'Leave application submitted.',
    bn: () => 'ছুটির আবেদন সংরক্ষিত হয়েছে।',
  },
  import_completed: {
    en: (p) => `Import completed (${p?.count ?? 0} records).`,
    bn: (p) => `ইমপোর্ট সম্পন্ন হয়েছে (${p?.count ?? 0} টি রেকর্ড)।`,
  },
  store_switched: {
    en: (p) => `Switched active store to "${p?.name ?? ''}".`,
    bn: (p) => `সক্রিয় স্টোর "${p?.name ?? ''}" এ পরিবর্তন হয়েছে।`,
  },
};

export function getToastMessage(key: ToastMessageKey, lang: Language = 'en', params?: Params): string {
  const entry = DICTIONARY[key];
  if (!entry) return '';
  return lang === 'bn' ? entry.bn(params) : entry.en(params);
}
