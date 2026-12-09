<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\ContactInquiry;
use App\Models\CustomerReview;
use App\Models\LandingAbExperiment;
use App\Models\LandingPage;
use App\Models\LandingRedirect;
use App\Models\NewsletterSubscriber;
use App\Models\Order;
use App\Models\ParlourBeforeAfterGallery;
use App\Models\ParlourPackage;
use App\Models\ParlourService;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use App\Models\WebsiteBanner;
use App\Models\WebsiteCollection;
use App\Models\WebsiteSection;
use App\Models\Wishlist;
use App\Services\FeatureFlagService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class StorefrontController extends Controller
{
    public function __construct(private readonly FeatureFlagService $features)
    {
    }

    private function storefrontMeta(): array
    {
        $website = SystemSetting::where('key', 'website_settings')->value('value') ?? [];
        $business = SystemSetting::where('key', 'business_invoice_settings')->value('value')
            ?? (SystemSetting::where('key', 'business_settings')->value('value') ?? []);
        $paymentTax = SystemSetting::where('key', 'payment_tax_settings')->value('value') ?? [];

        return [
            'website' => is_array($website) ? $website : [],
            'business' => is_array($business) ? $business : [],
            'features' => $this->features->all(),
            'brandPhone' => (string) ($business['phone'] ?? '01956591199'),
            'brandAddress' => (string) ($business['address'] ?? 'Mohammadpur, Adabor, Dhaka-1207'),
            'bkashNumber' => (string) ($paymentTax['bkash_number'] ?? $business['bkash_number'] ?? '01956-591199'),
            'nagadNumber' => (string) ($paymentTax['nagad_number'] ?? $business['nagad_number'] ?? '01956-591199'),
            'rocketNumber' => (string) ($paymentTax['rocket_number'] ?? $business['rocket_number'] ?? ''),
            'supportEmail' => (string) ($business['email'] ?? ''),
        ];
    }

    public function home()
    {
        $dressProducts = Product::where('division', 'Dress')
            ->where('status', 'Active')
            ->where('show_on_website', true)
            ->latest()
            ->take(8)
            ->get();

        $skincareProducts = Product::where('division', 'Skincare')
            ->where('status', 'Active')
            ->where('show_on_website', true)
            ->latest()
            ->take(8)
            ->get();

        $parlourServices = ParlourService::where('is_active', true)->latest()->take(6)->get();
        $collections = WebsiteCollection::where('is_active', true)->orderBy('sort_order')->get();
        $banners = WebsiteBanner::where('is_active', true)->orderBy('sort_order')->get();

        return view('storefront.home', array_merge($this->storefrontMeta(), [
            'dressProducts' => $dressProducts,
            'skincareProducts' => $skincareProducts,
            'parlourServices' => $parlourServices,
            'collections' => $collections,
            'banners' => $banners,
        ]));
    }

    public function dress(Request $request)
    {
        $query = Product::where('division', 'Dress')
            ->where('status', 'Active')
            ->where('show_on_website', true);

        if ($request->filled('category')) {
            $query->where('category', (string) $request->input('category'));
        }
        if ($request->filled('search')) {
            $q = (string) $request->input('search');
            $query->where('name', 'like', "%{$q}%");
        }

        $categories = ProductCategory::where('division', 'Dress')->where('is_active', true)->orderBy('sort_order')->get();

        return view('storefront.dress', array_merge($this->storefrontMeta(), [
            'products' => $query->latest()->paginate(24),
            'categories' => $categories,
        ]));
    }

    public function skincare(Request $request)
    {
        $query = Product::where('division', 'Skincare')
            ->where('status', 'Active')
            ->where('show_on_website', true);

        if ($request->filled('category')) {
            $query->where('category', (string) $request->input('category'));
        }
        if ($request->filled('skin_type')) {
            $query->where('skin_type', (string) $request->input('skin_type'));
        }
        if ($request->filled('search')) {
            $q = (string) $request->input('search');
            $query->where('name', 'like', "%{$q}%");
        }

        $categories = ProductCategory::where('division', 'Skincare')->where('is_active', true)->orderBy('sort_order')->get();

        return view('storefront.skincare', array_merge($this->storefrontMeta(), [
            'products' => $query->latest()->paginate(24),
            'categories' => $categories,
        ]));
    }

    public function collection(string $slug)
    {
        $collection = WebsiteCollection::where('slug', $slug)->where('is_active', true)->firstOrFail();
        $products = Product::where('status', 'Active')
            ->where('show_on_website', true)
            ->when($collection->division !== 'All', fn ($q) => $q->where('division', $collection->division))
            ->latest()
            ->paginate(24);

        return view('storefront.collection', array_merge($this->storefrontMeta(), [
            'collection' => $collection,
            'products' => $products,
        ]));
    }

    public function shopTheLook()
    {
        return view('storefront.shop-the-look', array_merge($this->storefrontMeta(), [
            'looks' => WebsiteSection::where('section_key', 'shop_the_look')->where('is_active', true)->orderBy('sort_order')->get(),
            'products' => Product::where('status', 'Active')->where('show_on_website', true)->latest()->take(24)->get(),
        ]));
    }

    public function search(Request $request)
    {
        $term = trim((string) $request->query('q', ''));
        $products = Product::where('status', 'Active')
            ->where('show_on_website', true)
            ->when($term !== '', fn ($q) => $q->where(fn ($sub) => $sub
                ->where('name', 'like', "%{$term}%")
                ->orWhere('category', 'like', "%{$term}%")
                ->orWhere('sku', 'like', "%{$term}%")))
            ->latest()
            ->paginate(24)
            ->withQueryString();

        if ($term !== '') {
            $setting = SystemSetting::firstOrNew(['key' => 'website_search_logs']);
            $setting->section = 'website';
            $items = is_array($setting->value['items'] ?? null) ? $setting->value['items'] : [];
            array_unshift($items, ['query' => $term, 'results' => $products->total(), 'at' => now()->toIso8601String()]);
            $setting->value = ['items' => array_slice($items, 0, 200)];
            $setting->save();
        }

        return view('storefront.search', array_merge($this->storefrontMeta(), [
            'term' => $term,
            'products' => $products,
        ]));
    }

    public function productDetail(string $slug)
    {
        $product = Product::where('slug', $slug)
            ->orWhere('id', is_numeric($slug) ? (int) $slug : 0)
            ->firstOrFail();

        $reviews = CustomerReview::where('product_id', $product->id)
            ->where('status', 'Approved')
            ->latest()
            ->get();

        $related = Product::where('division', $product->division)
            ->where('id', '!=', $product->id)
            ->where('status', 'Active')
            ->take(4)
            ->get();

        return view('storefront.product', array_merge($this->storefrontMeta(), [
            'product' => $product,
            'reviews' => $reviews,
            'related' => $related,
        ]));
    }

    public function beautyParlour()
    {
        $categories = \App\Models\ParlourCategory::where('is_active', true)->orderBy('sort_order')->get();
        $services = ParlourService::where('is_active', true)
            ->where(fn ($q) => $q->whereNull('publication_status')->orWhere('publication_status', 'Published'))
            ->where('online_booking_enabled', true)
            ->orderBy('sort_order')->get();
        $artists = ParlourArtist::where('is_active', true)->where('is_booking_enabled', true)->orderBy('id')->get();
        $branches = \App\Models\ParlourBranch::where('is_active', true)->orderBy('id')->get();
        $promos = \App\Models\Coupon::whereIn('division', ['All', 'Beauty Parlour'])->where('status', 'Active')->get();
        $reviews = CustomerReview::with('parlourService')
            ->where('status', 'Approved')
            ->where(fn ($q) => $q->where('review_source', 'beauty_service')->orWhere('division', 'Beauty Parlour'))
            ->latest()->take(20)->get();

        return view('storefront.parlour', array_merge($this->storefrontMeta(), [
            'categories' => $categories,
            'services' => $services,
            'packages' => ParlourPackage::where('is_active', true)->get(),
            'artists' => $artists,
            'branches' => $branches,
            'promos' => $promos,
            'reviews' => $reviews,
            'gallery' => ParlourBeforeAfterGallery::where('is_published', true)->where('customer_consent_signed', true)->latest()->get(),
            'parlourConfig' => SystemSetting::where('key', 'beauty_parlour_config')->value('value') ?? [],
        ]));
    }

    public function landing(Request $request, string $slug)
    {
        $redirect = LandingRedirect::where('from_slug', $slug)->where('is_active', true)->first();
        if ($redirect) {
            return redirect()->to('/p/' . ltrim($redirect->to_slug, '/'), (int) ($redirect->status_code ?: 301));
        }

        $page = LandingPage::where('slug', $slug)->firstOrFail();
        if ($page->status !== 'Published') {
            $token = (string) $request->query('preview_token', '');
            if ($token === '' || $token !== (string) $page->draft_preview_token) {
                abort(404);
            }
        }

        $experiment = LandingAbExperiment::where('status', 'Running')
            ->where('page_a_id', $page->id)
            ->first();

        $variant = 'A';
        if ($experiment && random_int(1, 100) <= (int) $experiment->traffic_split_a_pct) {
            $variant = 'A';
        } elseif ($experiment && $experiment->page_b_id) {
            $alt = LandingPage::find($experiment->page_b_id);
            if ($alt && $alt->status === 'Published') {
                $page = $alt;
                $variant = 'B';
            }
        }

        return view('storefront.landing', array_merge($this->storefrontMeta(), [
            'page' => $page,
            'experiment' => $experiment,
            'abVariant' => $variant,
        ]));
    }

    public function trackOrder(Request $request)
    {
        $order = null;
        if ($request->filled('order_number') && $request->filled('phone')) {
            $order = Order::with(['items', 'shipments'])
                ->where('order_number', trim((string) $request->input('order_number')))
                ->where('customer_phone', trim((string) $request->input('phone')))
                ->first();
        }

        return view('storefront.track-order', array_merge($this->storefrontMeta(), [
            'order' => $order,
        ]));
    }

    public function cmsPage(string $slug)
    {
        $pages = SystemSetting::where('key', 'website_cms_pages')->value('value') ?? [];
        $page = $pages[$slug] ?? [
            'slug' => $slug,
            'title' => ucfirst(str_replace('-', ' ', $slug)),
            'content' => 'ALVINA Women\'s Collection information page.',
        ];

        return view('storefront.cms-page', array_merge($this->storefrontMeta(), [
            'cmsPage' => $page,
        ]));
    }

    public function contact()
    {
        return view('storefront.contact', $this->storefrontMeta());
    }

    public function submitContact(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:180'],
            'subject' => ['required', 'string', 'max:160'],
            'message' => ['required', 'string', 'max:1500'],
        ]);

        ContactInquiry::create(array_merge($data, ['status' => 'Open']));

        return back()->with('success', 'Thank you for contacting ALVINA. Our team will respond shortly.');
    }

    public function subscribeNewsletter(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:180'],
            'name' => ['nullable', 'string', 'max:120'],
        ]);

        NewsletterSubscriber::updateOrCreate(
            ['email' => strtolower(trim($data['email']))],
            ['name' => $data['name'] ?? null, 'source' => 'Website', 'status' => 'Subscribed', 'subscribed_at' => now()]
        );

        return back()->with('success', 'Subscribed to ALVINA updates!');
    }

    public function supportChat(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['nullable', 'string', 'max:30'],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        $ticket = SupportTicket::create([
            'ticket_no' => 'TKT-' . strtoupper(Str::random(7)),
            'customer_id' => Auth::guard('customer')->id(),
            'customer_phone' => $data['phone'] ?? Auth::guard('customer')->user()?->phone,
            'channel' => 'Web',
            'subject' => 'Storefront Chat Inquiry',
            'messages' => [[
                'sender' => 'Customer',
                'text' => $data['message'],
                'sent_at' => now()->toIso8601String(),
            ]],
            'status' => 'Open',
        ]);

        return response()->json([
            'ok' => true,
            'ticket_no' => $ticket->ticket_no,
            'reply' => 'ধন্যবাদ! আপনার বার্তাটি আমাদের ALVINA সাপোর্ট টিমের কাছে পৌঁছেছে। প্রয়োজনে কল করুন: 01956591199।',
        ]);
    }

    public function toggleWishlist(Request $request)
    {
        $customer = Auth::guard('customer')->user();
        if (! $customer) {
            return redirect()->route('customer.login');
        }

        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
        ]);

        $existing = Wishlist::where('customer_id', $customer->id)
            ->where('product_id', $data['product_id'])
            ->first();

        if ($existing) {
            $existing->delete();
        } else {
            Wishlist::create([
                'customer_id' => $customer->id,
                'product_id' => $data['product_id'],
            ]);
        }

        return back()->with('success', 'Wishlist updated.');
    }

    public function joinAffiliate(Request $request)
    {
        $customer = Auth::guard('customer')->user();
        if (! $customer) {
            return redirect()->route('customer.login');
        }

        $customer->update([
            'is_affiliate' => true,
            'referral_code' => $customer->referral_code ?: strtoupper(Str::random(8)),
        ]);

        return back()->with('success', 'Affiliate membership activated! Share your code: ' . $customer->referral_code);
    }

    public function submitReview(Request $request, Product $product)
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:1000'],
        ]);

        CustomerReview::create([
            'product_id' => $product->id,
            'customer_id' => Auth::guard('customer')->id(),
            'customer_name' => $data['customer_name'],
            'rating' => $data['rating'],
            'comment' => $data['comment'],
            'status' => 'Pending',
        ]);

        return back()->with('success', 'Review submitted for moderation.');
    }
}
