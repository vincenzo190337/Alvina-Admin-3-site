<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCart;
use App\Models\ContactInquiry;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerFeedback;
use App\Models\CustomerReview;
use App\Models\LoyaltyLedger;
use App\Models\NewsletterSubscriber;
use App\Models\Order;
use App\Models\Product;
use App\Models\ReferralRecord;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use App\Models\WebsiteBanner;
use App\Models\WebsiteCollection;
use App\Models\WebsiteSection;
use App\Models\Wishlist;
use App\Services\AuditLogService;
use App\Services\OrderWorkflowService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminWebsiteController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $orders,
        private readonly AuditLogService $audit
    ) {
    }

    private function getSetting(string $key, array $default = []): array
    {
        $val = SystemSetting::where('key', $key)->value('value');

        return is_array($val) ? $val : $default;
    }

    private function saveSetting(string $key, string $section, array $payload, Request $request): void
    {
        $setting = SystemSetting::firstOrNew(['key' => $key]);
        $setting->section = $section;
        $setting->previous_snapshot = $setting->value;
        $setting->value = array_merge(is_array($setting->value) ? $setting->value : [], $payload);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();
    }

    public function overview()
    {
        return view('admin.website.overview', [
            'stats' => [
                'websiteOrders' => Order::where('source', 'Website')->count(),
                'publishedProducts' => Product::where('show_on_website', true)->where('status', 'Active')->count(),
                'abandonedCarts' => AbandonedCart::where('status', 'Open')->count(),
                'subscribers' => NewsletterSubscriber::where('status', 'Subscribed')->count(),
                'pendingReviews' => CustomerReview::where('status', 'Pending')->count(),
                'collections' => WebsiteCollection::where('is_active', true)->count(),
            ],
            'websiteSettings' => $this->getSetting('website_settings'),
            'recentOrders' => Order::where('source', 'Website')->latest()->take(10)->get(),
        ]);
    }

    public function groupHub(string $group)
    {
        return view('admin.website.group-hub', [
            'group' => $group,
            'websiteSettings' => $this->getSetting('website_settings'),
        ]);
    }

    public function groupOrdersCustomers()
    {
        return $this->groupHub('orders-customers');
    }

    public function groupCatalogCollections()
    {
        return $this->groupHub('catalog-collections');
    }

    public function groupOffersLoyalty()
    {
        return $this->groupHub('offers-loyalty');
    }

    public function groupDesignContent()
    {
        return $this->groupHub('design-content');
    }

    public function groupAnalyticsSeo()
    {
        return $this->groupHub('analytics-seo');
    }

    public function groupSettingsChannels()
    {
        return $this->groupHub('settings-channels');
    }

    public function storefrontStatus()
    {
        return view('admin.website.status', [
            'websiteSettings' => $this->getSetting('website_settings'),
            'maintenance' => $this->getSetting('maintenance_settings', ['website_maintenance' => false]),
        ]);
    }

    public function toggleStorefront(Request $request)
    {
        $enabled = $request->boolean('storefront_live');
        $this->saveSetting('website_settings', 'website', ['storefront_live' => $enabled], $request);
        $this->audit->record('website', 'Storefront live status toggled', null, null, ['live' => $enabled], $request);

        return back()->with('success', $enabled ? 'Storefront is live.' : 'Storefront paused.');
    }

    public function quickPublish(Request $request)
    {
        $this->saveSetting('website_settings', 'website', ['last_published_at' => now()->toIso8601String()], $request);
        $this->audit->record('website', 'Website configuration published', null, null, [], $request);

        return back()->with('success', 'Website configuration published.');
    }

    public function orders(Request $request)
    {
        $query = Order::with('items')->whereIn('source', ['Website', 'Landing'])->latest();
        if ($request->filled('status') && $request->input('status') !== 'All') {
            $query->where('status', (string) $request->input('status'));
        }

        return view('admin.website.orders', [
            'orders' => $query->paginate(25)->withQueryString(),
        ]);
    }

    public function orderDetail(Order $order)
    {
        return view('admin.orders.show', [
            'order' => $order->load(['items.product', 'customer', 'shipments', 'exchanges']),
            'couriers' => \App\Services\CourierGatewayService::SUPPORTED_COURIERS,
        ]);
    }

    public function updateOrderStatus(Request $request, Order $order)
    {
        $data = $request->validate(['status' => ['required', 'string', 'max:40']]);
        $this->orders->transitionStatus($order, $data['status']);

        return back()->with('success', "Website order {$order->order_number} marked as {$data['status']}.");
    }

    public function exportOrders(): StreamedResponse
    {
        $rows = Order::whereIn('source', ['Website', 'Landing'])->latest()->take(500)->get();

        return response()->streamDownload(function () use ($rows): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Order No', 'Customer', 'Phone', 'Division', 'Total', 'Status', 'Date']);
            foreach ($rows as $row) {
                fputcsv($out, [
                    $row->order_number,
                    $row->customer_name,
                    $row->customer_phone,
                    $row->division,
                    $row->total_amount,
                    $row->status,
                    $row->created_at?->toDateTimeString(),
                ]);
            }
            fclose($out);
        }, 'alvina-website-orders.csv', ['Content-Type' => 'text/csv']);
    }

    public function customers(Request $request)
    {
        $query = Customer::latest();
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(fn ($q) => $q->where('name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%"));
        }

        return view('admin.website.customers', [
            'customers' => $query->paginate(25)->withQueryString(),
        ]);
    }

    public function customerDetail(Customer $customer)
    {
        return view('admin.customers.show', [
            'customer' => $customer->load(['orders', 'notes', 'feedback']),
        ]);
    }

    public function toggleCustomerBlock(Request $request, Customer $customer)
    {
        $customer->update(['is_blacklisted' => ! $customer->is_blacklisted]);
        $this->audit->record('website', 'Toggled customer block', Customer::class, $customer->id, [], $request);

        return back()->with('success', 'Customer block status updated.');
    }

    public function cartsWishlists()
    {
        return view('admin.website.carts-wishlists', [
            'carts' => AbandonedCart::latest()->paginate(25),
            'wishlists' => Wishlist::with(['customer', 'product'])->latest()->take(40)->get(),
        ]);
    }

    public function remindAbandonedCart(AbandonedCart $cart)
    {
        $cart->update(['status' => 'Reminded', 'reminded_at' => now()]);

        return back()->with('success', 'Abandoned cart reminder marked as sent.');
    }

    public function deleteAbandonedCart(AbandonedCart $cart)
    {
        $cart->delete();

        return back()->with('success', 'Abandoned cart removed.');
    }

    public function feedback()
    {
        return view('admin.website.feedback', [
            'feedbackList' => CustomerFeedback::with(['customer', 'order'])->latest()->paginate(25),
            'inquiries' => ContactInquiry::latest()->take(30)->get(),
        ]);
    }

    public function resolveFeedback(Request $request, CustomerFeedback $feedback)
    {
        $data = $request->validate(['resolution_notes' => ['nullable', 'string', 'max:500']]);
        $feedback->update([
            'status' => 'Resolved',
            'resolution_notes' => $data['resolution_notes'] ?? 'Resolved by admin',
        ]);

        return back()->with('success', 'Feedback marked resolved.');
    }

    public function messages()
    {
        return view('admin.website.messages', [
            'tickets' => SupportTicket::with('customer')->latest()->paginate(25),
            'inquiries' => ContactInquiry::latest()->take(30)->get(),
        ]);
    }

    public function replyMessage(Request $request, SupportTicket $ticket)
    {
        $data = $request->validate(['reply' => ['required', 'string', 'max:2000']]);
        $messages = is_array($ticket->messages) ? $ticket->messages : [];
        $messages[] = [
            'sender' => $request->user()?->name ?? 'Admin',
            'text' => $data['reply'],
            'sent_at' => now()->toIso8601String(),
        ];
        $ticket->update(['messages' => $messages, 'status' => 'Answered']);

        return back()->with('success', 'Reply added to conversation.');
    }

    public function reviews()
    {
        return view('admin.website.reviews', [
            'reviews' => CustomerReview::with('product')->latest()->paginate(25),
        ]);
    }

    public function moderateReview(Request $request, CustomerReview $review)
    {
        $data = $request->validate(['status' => ['required', 'in:Approved,Rejected,Pending']]);
        $review->update(['status' => $data['status']]);

        return back()->with('success', 'Review status updated.');
    }

    public function deleteReview(CustomerReview $review)
    {
        $review->delete();

        return back()->with('success', 'Review deleted.');
    }

    public function catalog(Request $request)
    {
        $query = Product::latest();
        if ($request->filled('division') && $request->input('division') !== 'All') {
            $query->where('division', (string) $request->input('division'));
        }

        return view('admin.website.catalog', [
            'products' => $query->paginate(25)->withQueryString(),
        ]);
    }

    public function toggleProductVisibility(Product $product)
    {
        $product->update(['show_on_website' => ! $product->show_on_website]);

        return back()->with('success', "Website visibility updated for {$product->name}.");
    }

    public function bulkVisibility(Request $request)
    {
        $data = $request->validate([
            'product_ids' => ['required', 'array'],
            'product_ids.*' => ['integer', 'exists:products,id'],
            'visible' => ['required', 'boolean'],
        ]);

        Product::whereIn('id', $data['product_ids'])->update(['show_on_website' => (bool) $data['visible']]);

        return back()->with('success', 'Bulk website visibility updated.');
    }

    public function collections()
    {
        return view('admin.website.collections', [
            'collections' => WebsiteCollection::orderBy('sort_order')->paginate(25),
        ]);
    }

    public function storeCollection(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'banner_image_url' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer'],
        ]);

        WebsiteCollection::create([
            'title' => $data['title'],
            'slug' => Str::slug($data['title']) . '-' . strtolower(Str::random(4)),
            'division' => $data['division'],
            'banner_image_url' => $data['banner_image_url'] ?? null,
            'description' => $data['description'] ?? null,
            'sort_order' => (int) ($data['sort_order'] ?? 0),
            'is_active' => true,
        ]);

        return back()->with('success', 'Website collection created.');
    }

    public function updateCollection(Request $request, WebsiteCollection $collection)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'banner_image_url' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $collection->update(array_merge($data, ['is_active' => $request->boolean('is_active', true)]));

        return back()->with('success', 'Website collection updated.');
    }

    public function destroyCollection(WebsiteCollection $collection)
    {
        $collection->delete();

        return back()->with('success', 'Website collection removed.');
    }

    public function shopTheLook()
    {
        $looks = WebsiteSection::where('section_key', 'shop_the_look')->orderBy('sort_order')->get();

        return view('admin.website.shop-the-look', [
            'looks' => $looks,
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function storeLook(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'division' => ['nullable', 'string', 'max:40'],
            'image_url' => ['required', 'string', 'max:500'],
            'product_ids' => ['nullable', 'array'],
        ]);

        WebsiteSection::create([
            'section_key' => 'shop_the_look',
            'division' => $data['division'] ?? 'Dress',
            'title' => $data['title'],
            'config' => [
                'image_url' => $data['image_url'],
                'product_ids' => $data['product_ids'] ?? [],
            ],
            'is_active' => true,
        ]);

        return back()->with('success', 'Shop the Look card saved.');
    }

    public function destroyLook(int $id)
    {
        WebsiteSection::where('id', $id)->where('section_key', 'shop_the_look')->delete();

        return back()->with('success', 'Look removed.');
    }

    public function couponsOffers()
    {
        return view('admin.website.coupons-offers', [
            'coupons' => Coupon::latest()->paginate(25),
        ]);
    }

    public function storeOffer(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:coupons,code'],
            'discount_type' => ['required', 'in:percentage,fixed,free_delivery'],
            'discount_value' => ['required', 'numeric', 'min:0'],
            'min_order_value' => ['nullable', 'numeric', 'min:0'],
            'division' => ['nullable', 'in:All,Dress,Skincare,Beauty Parlour'],
        ]);

        Coupon::create([
            'code' => strtoupper(trim($data['code'])),
            'discount_type' => $data['discount_type'],
            'discount_value' => $data['discount_value'],
            'min_order_value' => $data['min_order_value'] ?? 0,
            'division' => $data['division'] ?? 'All',
            'status' => 'Active',
        ]);

        return back()->with('success', 'Offer coupon saved.');
    }

    public function toggleOffer(Coupon $coupon)
    {
        $coupon->update(['status' => $coupon->status === 'Active' ? 'Inactive' : 'Active']);

        return back()->with('success', 'Offer status updated.');
    }

    public function loyalty()
    {
        return view('admin.website.loyalty', [
            'config' => $this->getSetting('loyalty_settings', ['points_per_100_bdt' => 1, 'redeem_100_points_bdt' => 50]),
            'ledgers' => LoyaltyLedger::with('customer')->latest()->paginate(25),
            'customers' => Customer::orderBy('name')->take(100)->get(),
        ]);
    }

    public function saveLoyaltyConfig(Request $request)
    {
        $this->saveSetting('loyalty_settings', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'Loyalty settings saved.');
    }

    public function adjustLoyaltyPoints(Request $request)
    {
        $data = $request->validate([
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'points_delta' => ['required', 'integer', 'not_in:0'],
            'description' => ['nullable', 'string', 'max:240'],
        ]);

        DB::transaction(function () use ($data, $request): void {
            $customer = Customer::lockForUpdate()->findOrFail((int) $data['customer_id']);
            $nextBalance = max(0, (int) $customer->loyalty_points + (int) $data['points_delta']);
            $customer->update(['loyalty_points' => $nextBalance]);

            LoyaltyLedger::create([
                'customer_id' => $customer->id,
                'points_delta' => (int) $data['points_delta'],
                'balance_after' => $nextBalance,
                'type' => $data['points_delta'] > 0 ? 'Adjust+' : 'Adjust-',
                'description' => $data['description'] ?? 'Manual admin adjustment',
                'created_by' => $request->user()?->name ?? 'Admin',
            ]);
        });

        return back()->with('success', 'Customer loyalty points adjusted.');
    }

    public function affiliates()
    {
        return view('admin.website.affiliates', [
            'referrals' => ReferralRecord::with(['referrer', 'referred'])->latest()->paginate(25),
            'config' => $this->getSetting('affiliate_settings', ['commission_pct' => 5, 'min_payout_bdt' => 500]),
        ]);
    }

    public function approveAffiliate(Customer $customer)
    {
        $customer->update(['is_affiliate' => true]);

        return back()->with('success', "{$customer->name} approved as affiliate.");
    }

    public function payoutAffiliate(Request $request)
    {
        $data = $request->validate([
            'referral_id' => ['required', 'integer', 'exists:referral_records,id'],
        ]);

        ReferralRecord::where('id', (int) $data['referral_id'])->update([
            'status' => 'Paid',
            'paid_at' => now(),
        ]);

        return back()->with('success', 'Affiliate referral commission marked paid.');
    }

    public function saveAffiliateConfig(Request $request)
    {
        $this->saveSetting('affiliate_settings', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'Affiliate program settings saved.');
    }

    public function branding()
    {
        return view('admin.website.branding', [
            'branding' => $this->getSetting('website_branding'),
        ]);
    }

    public function saveBranding(Request $request)
    {
        $this->saveSetting('website_branding', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'Branding & header settings saved.');
    }

    public function banners()
    {
        return view('admin.website.banners', [
            'banners' => WebsiteBanner::orderBy('sort_order')->get(),
        ]);
    }

    public function saveBanners(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'placement' => ['required', 'string', 'max:60'],
            'image_url' => ['required', 'string', 'max:500'],
            'mobile_image_url' => ['nullable', 'string', 'max:500'],
            'cta_label' => ['nullable', 'string', 'max:80'],
            'cta_url' => ['nullable', 'string', 'max:300'],
            'sort_order' => ['nullable', 'integer'],
        ]);

        WebsiteBanner::create(array_merge($data, ['is_active' => true, 'sort_order' => (int) ($data['sort_order'] ?? 0)]));

        return back()->with('success', 'Banner saved.');
    }

    public function deleteBanner(int $index)
    {
        WebsiteBanner::where('id', $index)->delete();

        return back()->with('success', 'Banner removed.');
    }

    public function contentPages()
    {
        return view('admin.website.pages', [
            'pages' => $this->getSetting('website_cms_pages', []),
        ]);
    }

    public function saveContentPage(Request $request)
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:80'],
            'title' => ['required', 'string', 'max:160'],
            'content' => ['required', 'string'],
        ]);

        $pages = $this->getSetting('website_cms_pages', []);
        $slug = Str::slug($data['slug']);
        $pages[$slug] = [
            'slug' => $slug,
            'title' => $data['title'],
            'content' => $data['content'],
            'updated_at' => now()->toIso8601String(),
        ];
        $this->saveSetting('website_cms_pages', 'website', $pages, $request);

        return back()->with('success', 'Content page saved.');
    }

    public function deleteContentPage(Request $request, string $slug)
    {
        $pages = $this->getSetting('website_cms_pages', []);
        unset($pages[$slug]);
        $setting = SystemSetting::firstOrNew(['key' => 'website_cms_pages']);
        $setting->section = 'website';
        $setting->value = $pages;
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Content page removed.');
    }

    public function seo()
    {
        return view('admin.website.seo', [
            'seo' => $this->getSetting('website_seo'),
        ]);
    }

    public function saveSeo(Request $request)
    {
        $this->saveSetting('website_seo', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'SEO metadata saved.');
    }

    public function searchLogs()
    {
        return view('admin.website.search-logs', [
            'logs' => $this->getSetting('website_search_logs', ['items' => []])['items'] ?? [],
        ]);
    }

    public function clearSearchLogs(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'website_search_logs']);
        $setting->section = 'website';
        $setting->value = ['items' => []];
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Search logs cleared.');
    }

    public function analytics()
    {
        return view('admin.website.analytics', [
            'tracking' => $this->getSetting('website_tracking'),
            'websiteOrders' => Order::where('source', 'Website')->count(),
            'landingOrders' => Order::where('channel_type', 'Landing')->count(),
        ]);
    }

    public function saveTracking(Request $request)
    {
        $this->saveSetting('website_tracking', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'Tracking pixel configuration saved.');
    }

    public function websiteSettings()
    {
        return view('admin.website.settings', [
            'websiteSettings' => $this->getSetting('website_settings'),
        ]);
    }

    public function saveWebsiteSettings(Request $request)
    {
        $this->saveSetting('website_settings', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'Website settings saved.');
    }

    public function subscribers()
    {
        return view('admin.website.subscribers', [
            'subscribers' => NewsletterSubscriber::latest()->paginate(30),
        ]);
    }

    public function addSubscriber(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:180'],
            'name' => ['nullable', 'string', 'max:120'],
        ]);

        NewsletterSubscriber::updateOrCreate(
            ['email' => strtolower(trim($data['email']))],
            ['name' => $data['name'] ?? null, 'source' => 'Admin', 'status' => 'Subscribed', 'subscribed_at' => now()]
        );

        return back()->with('success', 'Subscriber saved.');
    }

    public function exportSubscribers(): StreamedResponse
    {
        $subs = NewsletterSubscriber::latest()->get();

        return response()->streamDownload(function () use ($subs): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Email', 'Name', 'Source', 'Status', 'Subscribed At']);
            foreach ($subs as $sub) {
                fputcsv($out, [$sub->email, $sub->name, $sub->source, $sub->status, $sub->subscribed_at?->toDateTimeString()]);
            }
            fclose($out);
        }, 'alvina-subscribers.csv', ['Content-Type' => 'text/csv']);
    }

    public function deleteSubscriber(string $email)
    {
        NewsletterSubscriber::where('email', $email)->delete();

        return back()->with('success', 'Subscriber removed.');
    }

    public function websiteNotifications()
    {
        return view('admin.website.notifications', [
            'notifications' => $this->getSetting('website_notifications'),
        ]);
    }

    public function saveWebsiteNotifications(Request $request)
    {
        $this->saveSetting('website_notifications', 'website', $request->except(['_token']), $request);

        return back()->with('success', 'Website notification settings saved.');
    }

    public function paymentDeliveryHub()
    {
        return view('admin.website.payment-delivery', [
            'payment' => $this->getSetting('payment_settings'),
            'delivery' => $this->getSetting('delivery_settings'),
        ]);
    }

    public function savePaymentDeliveryHub(Request $request)
    {
        $this->saveSetting('delivery_settings', 'delivery', $request->only(['insideDhakaFee', 'subDhakaFee', 'outsideDhakaFee']), $request);
        $this->saveSetting('payment_settings', 'payment', $request->except(['_token', 'insideDhakaFee', 'subDhakaFee', 'outsideDhakaFee']), $request);

        return back()->with('success', 'Storefront payment & delivery configuration saved.');
    }
}
