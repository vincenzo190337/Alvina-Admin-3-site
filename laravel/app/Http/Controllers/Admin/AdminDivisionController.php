<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\CustomerReview;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\SystemSetting;
use App\Models\WebsiteBanner;
use App\Services\AuditLogService;
use Illuminate\Http\Request;

class AdminDivisionController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    private function divisionOverview(string $division, string $viewName)
    {
        $products = Product::where('division', $division);
        $orders = Order::where('division', $division);

        return view($viewName, [
            'division' => $division,
            'kpis' => [
                'totalProducts' => (clone $products)->count(),
                'activeProducts' => (clone $products)->where('status', 'Active')->count(),
                'lowStock' => (clone $products)->whereColumn('stock_qty', '<=', 'low_stock_threshold')->count(),
                'totalOrders' => (clone $orders)->count(),
                'revenue' => (float) (clone $orders)->where('status', '!=', 'Cancelled')->sum('total_amount'),
            ],
            'recentOrders' => (clone $orders)->latest()->take(10)->get(),
            'settings' => SystemSetting::where('key', strtolower($division) . '_division_settings')->value('value') ?? [],
        ]);
    }

    public function dressOverview()
    {
        return $this->divisionOverview('Dress', 'admin.divisions.dress.overview');
    }

    public function dressProducts(Request $request)
    {
        $query = Product::where('division', 'Dress')->latest();
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where('name', 'like', "%{$s}%");
        }

        return view('admin.divisions.dress.products', [
            'products' => $query->paginate(25)->withQueryString(),
            'categories' => ProductCategory::where('division', 'Dress')->orderBy('sort_order')->get(),
        ]);
    }

    public function dressCategories()
    {
        return view('admin.divisions.dress.categories', [
            'categories' => ProductCategory::where('division', 'Dress')->orderBy('sort_order')->get(),
        ]);
    }

    public function dressBanners()
    {
        return view('admin.divisions.dress.banners', [
            'banners' => WebsiteBanner::where('division', 'Dress')->orderBy('sort_order')->get(),
            'settings' => SystemSetting::where('key', 'dress_division_settings')->value('value') ?? [],
        ]);
    }

    public function saveDressBanners(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'placement' => ['nullable', 'string', 'max:60'],
            'image_url' => ['required', 'string', 'max:500'],
            'cta_label' => ['nullable', 'string', 'max:80'],
            'cta_url' => ['nullable', 'string', 'max:300'],
        ]);

        WebsiteBanner::create([
            'title' => $data['title'],
            'division' => 'Dress',
            'placement' => $data['placement'] ?? 'division_hero',
            'image_url' => $data['image_url'],
            'cta_label' => $data['cta_label'] ?? null,
            'cta_url' => $data['cta_url'] ?? '/dress',
            'is_active' => true,
        ]);

        return back()->with('success', 'Dress division banner saved.');
    }

    public function dressOffersReviews()
    {
        return view('admin.divisions.dress.offers-reviews', [
            'coupons' => Coupon::whereIn('division', ['All', 'Dress'])->latest()->get(),
            'reviews' => CustomerReview::whereHas('product', fn ($q) => $q->where('division', 'Dress'))->latest()->paginate(20),
        ]);
    }

    public function saveDressSettings(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'dress_division_settings']);
        $setting->section = 'divisions';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        $this->audit->record('divisions', 'Updated Dress division settings', SystemSetting::class, $setting->id, [], $request);

        return back()->with('success', 'Dress division settings saved.');
    }

    public function skincareOverview()
    {
        return $this->divisionOverview('Skincare', 'admin.divisions.skincare.overview');
    }

    public function skincareProducts(Request $request)
    {
        $query = Product::where('division', 'Skincare')->latest();
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where('name', 'like', "%{$s}%");
        }

        return view('admin.divisions.skincare.products', [
            'products' => $query->paginate(25)->withQueryString(),
            'categories' => ProductCategory::where('division', 'Skincare')->orderBy('sort_order')->get(),
        ]);
    }

    public function skincareCategories()
    {
        return view('admin.divisions.skincare.categories', [
            'categories' => ProductCategory::where('division', 'Skincare')->orderBy('sort_order')->get(),
        ]);
    }

    public function skincareBanners()
    {
        return view('admin.divisions.skincare.banners', [
            'banners' => WebsiteBanner::where('division', 'Skincare')->orderBy('sort_order')->get(),
            'settings' => SystemSetting::where('key', 'skincare_division_settings')->value('value') ?? [],
        ]);
    }

    public function saveSkincareBanners(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'placement' => ['nullable', 'string', 'max:60'],
            'image_url' => ['required', 'string', 'max:500'],
            'cta_label' => ['nullable', 'string', 'max:80'],
            'cta_url' => ['nullable', 'string', 'max:300'],
        ]);

        WebsiteBanner::create([
            'title' => $data['title'],
            'division' => 'Skincare',
            'placement' => $data['placement'] ?? 'division_hero',
            'image_url' => $data['image_url'],
            'cta_label' => $data['cta_label'] ?? null,
            'cta_url' => $data['cta_url'] ?? '/skincare',
            'is_active' => true,
        ]);

        return back()->with('success', 'Skincare division banner saved.');
    }

    public function skincareOffersReviews()
    {
        return view('admin.divisions.skincare.offers-reviews', [
            'coupons' => Coupon::whereIn('division', ['All', 'Skincare'])->latest()->get(),
            'reviews' => CustomerReview::whereHas('product', fn ($q) => $q->where('division', 'Skincare'))->latest()->paginate(20),
        ]);
    }

    public function saveSkincareSettings(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'skincare_division_settings']);
        $setting->section = 'divisions';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        $this->audit->record('divisions', 'Updated Skincare division settings', SystemSetting::class, $setting->id, [], $request);

        return back()->with('success', 'Skincare division settings saved.');
    }
}
