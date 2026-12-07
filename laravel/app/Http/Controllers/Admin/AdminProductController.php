<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use App\Models\CustomerReview;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\SystemSetting;
use App\Models\WebsiteCollection;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminProductController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index(Request $request)
    {
        $query = Product::latest();

        if ($request->filled('division') && $request->input('division') !== 'All') {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(fn ($q) => $q->where('name', 'like', "%{$s}%")->orWhere('sku', 'like', "%{$s}%")->orWhere('barcode', 'like', "%{$s}%"));
        }

        return view('admin.products.index', [
            'products' => $query->paginate(25)->withQueryString(),
            'categories' => ProductCategory::orderBy('sort_order')->get(),
            'collections' => WebsiteCollection::orderBy('sort_order')->get(),
        ]);
    }

    public function create()
    {
        return view('admin.products.create', [
            'categories' => ProductCategory::orderBy('sort_order')->get(),
            'collections' => WebsiteCollection::orderBy('sort_order')->get(),
        ]);
    }

    public function show(Product $product)
    {
        return view('admin.products.show', [
            'product' => $product->load(['variants', 'reviews', 'stockMovements']),
        ]);
    }

    public function edit(Product $product)
    {
        return view('admin.products.edit', [
            'product' => $product->load('variants'),
            'categories' => ProductCategory::orderBy('sort_order')->get(),
            'collections' => WebsiteCollection::orderBy('sort_order')->get(),
        ]);
    }

    public function store(StoreProductRequest $request)
    {
        $data = $request->validated();
        if (empty($data['slug'])) {
            $data['slug'] = Str::slug($data['name']) . '-' . strtolower(Str::random(4));
        }

        $product = Product::create($data);
        $this->audit->record('products', 'Product Created', Product::class, $product->id, ['sku' => $product->sku], $request);

        return back()->with('success', "Product {$product->name} saved.");
    }

    public function update(UpdateProductRequest $request, Product $product)
    {
        $oldPrice = (float) $product->selling_price;
        $product->update($request->validated());

        if ($oldPrice !== (float) $product->selling_price) {
            $history = SystemSetting::where('key', 'product_price_history')->value('value') ?? ['entries' => []];
            $entries = is_array($history['entries'] ?? null) ? $history['entries'] : [];
            array_unshift($entries, [
                'product_id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'old_price' => $oldPrice,
                'new_price' => (float) $product->selling_price,
                'changed_by' => $request->user()?->name ?? 'Admin',
                'changed_at' => now()->toIso8601String(),
            ]);
            SystemSetting::updateOrCreate(
                ['key' => 'product_price_history'],
                ['section' => 'products', 'value' => ['entries' => array_slice($entries, 0, 200)]]
            );
        }

        $this->audit->record('products', 'Product Updated', Product::class, $product->id, ['sku' => $product->sku], $request);

        return back()->with('success', "Product {$product->name} updated.");
    }

    public function destroy(Request $request, Product $product)
    {
        $product->delete();
        $this->audit->record('products', 'Product Archived', Product::class, $product->id, [], $request);

        return back()->with('success', 'Product moved to archive.');
    }

    public function duplicate(Request $request, Product $product)
    {
        $copy = $product->replicate();
        $copy->name = $product->name . ' (Copy)';
        $copy->sku = $product->sku . '-' . strtoupper(Str::random(4));
        $copy->slug = Str::slug($copy->name) . '-' . strtolower(Str::random(4));
        $copy->save();

        $this->audit->record('products', 'Product Duplicated', Product::class, $copy->id, [], $request);

        return back()->with('success', "Duplicated as {$copy->name}.");
    }

    public function toggleStatus(Product $product)
    {
        $product->update(['status' => $product->status === 'Active' ? 'Inactive' : 'Active']);

        return back()->with('success', "Product status toggled to {$product->status}.");
    }

    public function bulkAction(Request $request)
    {
        $data = $request->validate([
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['integer', 'exists:products,id'],
            'action' => ['required', 'in:activate,deactivate,delete,show_website,hide_website'],
        ]);

        $query = Product::whereIn('id', $data['product_ids']);
        match ($data['action']) {
            'activate' => $query->update(['status' => 'Active']),
            'deactivate' => $query->update(['status' => 'Inactive']),
            'show_website' => $query->update(['show_on_website' => true]),
            'hide_website' => $query->update(['show_on_website' => false]),
            'delete' => $query->delete(),
        };

        return back()->with('success', 'Bulk product action applied.');
    }

    public function export(): StreamedResponse
    {
        $products = Product::orderBy('name')->get();

        return response()->streamDownload(function () use ($products): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['SKU', 'Barcode', 'Name', 'Division', 'Category', 'Cost Price', 'Selling Price', 'Stock Qty', 'Status']);
            foreach ($products as $p) {
                fputcsv($out, [$p->sku, $p->barcode, $p->name, $p->division, $p->category, $p->cost_price, $p->selling_price, $p->stock_qty, $p->status]);
            }
            fclose($out);
        }, 'alvina-products.csv', ['Content-Type' => 'text/csv']);
    }

    public function import(Request $request)
    {
        $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:2048']]);
        $rows = array_map('str_getcsv', file($request->file('file')->getRealPath()));
        $header = array_shift($rows) ?: [];
        $count = 0;

        foreach ($rows as $row) {
            if (count($row) < 3) {
                continue;
            }
            $name = trim((string) ($row[2] ?? $row[0] ?? ''));
            if ($name === '') {
                continue;
            }
            Product::updateOrCreate(
                ['sku' => trim((string) ($row[0] ?: 'SKU-' . strtoupper(Str::random(6))))],
                [
                    'name' => $name,
                    'slug' => Str::slug($name) . '-' . strtolower(Str::random(4)),
                    'division' => in_array($row[3] ?? '', ['Dress', 'Skincare'], true) ? $row[3] : 'Dress',
                    'category' => (string) ($row[4] ?? 'General'),
                    'cost_price' => (float) ($row[5] ?? 0),
                    'selling_price' => (float) ($row[6] ?? 0),
                    'stock_qty' => (int) ($row[7] ?? 0),
                    'status' => 'Active',
                ]
            );
            $count++;
        }

        return back()->with('success', "Imported {$count} product(s).");
    }

    public function categories()
    {
        return view('admin.products.categories', [
            'categories' => ProductCategory::orderBy('sort_order')->get(),
            'collections' => WebsiteCollection::orderBy('sort_order')->get(),
        ]);
    }

    public function storeCategory(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'division' => ['required', 'string', 'in:Dress,Skincare'],
            'image_url' => ['nullable', 'string', 'max:500'],
        ]);

        ProductCategory::create([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']) . '-' . strtolower(Str::random(4)),
            'division' => $data['division'],
            'image_url' => $data['image_url'] ?? null,
        ]);

        return back()->with('success', 'Category added.');
    }

    public function updateCategory(Request $request, ProductCategory $category)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'division' => ['required', 'in:Dress,Skincare'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $category->update(array_merge($data, ['is_active' => $request->boolean('is_active', true)]));

        return back()->with('success', 'Category updated.');
    }

    public function destroyCategory(ProductCategory $category)
    {
        $category->delete();

        return back()->with('success', 'Category deleted.');
    }

    public function storeCollection(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'division' => ['required', 'string', 'in:All,Dress,Skincare,Beauty Parlour'],
            'banner_image_url' => ['nullable', 'string', 'max:500'],
            'description' => ['nullable', 'string'],
        ]);

        WebsiteCollection::create([
            'title' => $data['title'],
            'slug' => Str::slug($data['title']) . '-' . strtolower(Str::random(4)),
            'division' => $data['division'],
            'banner_image_url' => $data['banner_image_url'] ?? null,
            'description' => $data['description'] ?? null,
        ]);

        return back()->with('success', 'Collection saved.');
    }

    public function variantsSizes()
    {
        return view('admin.products.variants-sizes', [
            'products' => Product::orderBy('name')->get(),
            'variants' => ProductVariant::with('product')->latest()->paginate(30),
        ]);
    }

    public function saveVariantsSizes(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'sku' => ['required', 'string', 'max:60', 'unique:product_variants,sku'],
            'size' => ['nullable', 'string', 'max:40'],
            'color' => ['nullable', 'string', 'max:40'],
            'price_override' => ['nullable', 'numeric', 'min:0'],
            'stock_qty' => ['required', 'integer', 'min:0'],
        ]);

        ProductVariant::create(array_merge($data, ['is_active' => true]));

        return back()->with('success', 'Product variant saved.');
    }

    public function bundlesAttributes()
    {
        return view('admin.products.bundles-attributes', [
            'bundles' => SystemSetting::where('key', 'product_bundles_attributes')->value('value') ?? ['bundles' => [], 'attributes' => []],
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function saveBundlesAttributes(Request $request)
    {
        SystemSetting::updateOrCreate(
            ['key' => 'product_bundles_attributes'],
            ['section' => 'products', 'value' => $request->except(['_token']), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return back()->with('success', 'Bundles & attributes configuration saved.');
    }

    public function sizeGuides()
    {
        return view('admin.products.size-guides', [
            'guides' => SystemSetting::where('key', 'product_size_guides')->value('value') ?? ['guides' => []],
        ]);
    }

    public function saveSizeGuide(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'division' => ['required', 'in:Dress,Skincare'],
            'measurements_json' => ['nullable', 'string'],
        ]);

        $current = SystemSetting::where('key', 'product_size_guides')->value('value') ?? ['guides' => []];
        $guides = is_array($current['guides'] ?? null) ? $current['guides'] : [];
        $guides[] = [
            'id' => (string) Str::uuid(),
            'name' => $data['name'],
            'division' => $data['division'],
            'measurements' => $data['measurements_json'] ? (json_decode($data['measurements_json'], true) ?: []) : [],
        ];

        SystemSetting::updateOrCreate(
            ['key' => 'product_size_guides'],
            ['section' => 'products', 'value' => ['guides' => $guides], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return back()->with('success', 'Size guide saved.');
    }

    public function priceHistory()
    {
        $history = SystemSetting::where('key', 'product_price_history')->value('value') ?? ['entries' => []];

        return view('admin.products.price-history', [
            'entries' => $history['entries'] ?? [],
        ]);
    }

    public function barcodes()
    {
        return view('admin.products.barcodes', [
            'products' => Product::where('status', 'Active')->orderBy('name')->paginate(40),
        ]);
    }

    public function reviews()
    {
        return view('admin.products.reviews', [
            'reviews' => CustomerReview::with('product')->latest()->paginate(25),
        ]);
    }

    public function moderateReview(Request $request, CustomerReview $review)
    {
        $data = $request->validate(['status' => ['required', 'in:Approved,Rejected,Pending']]);
        $review->update(['status' => $data['status']]);

        return back()->with('success', 'Review status updated.');
    }
}
