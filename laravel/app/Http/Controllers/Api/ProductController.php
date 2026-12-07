<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CustomerReview;
use App\Models\Product;
use App\Models\ProductAttributeDefinition;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\CatalogPosSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Product::query()->latest();
        if ($request->filled('division') && $request->input('division') !== 'All') {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->boolean('low_stock')) {
            $query->whereColumn('stock_qty', '<=', 'low_stock_threshold');
        }
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$s}%")
                ->orWhere('sku', 'like', "%{$s}%")
                ->orWhere('barcode', 'like', "%{$s}%"));
        }

        if ($request->boolean('all')) {
            $items = $query->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values();

            return response()->json(['ok' => true, 'products' => $items]);
        }

        $paginated = $query->paginate(50);
        $paginated->getCollection()->transform(fn (Product $p) => CatalogPosSerializer::productToFrontend($p));

        return response()->json($paginated);
    }

    public function store(Request $request): JsonResponse
    {
        return $this->saveFrontend($request);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $request->merge(['id' => $product->id]);

        return $this->saveFrontend($request);
    }

    public function saveFrontend(Request $request): JsonResponse
    {
        $raw = is_array($request->input('product')) ? $request->input('product') : $request->all();
        $validator = validator($raw, [
            'id' => ['nullable', 'integer'],
            'name' => ['required', 'string', 'max:200'],
            'sku' => ['nullable', 'string', 'max:80'],
            'category' => ['required', 'string', 'max:120'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'selling_price' => ['nullable', 'numeric', 'min:0'],
            'offer' => ['nullable', 'numeric', 'min:0'],
            'discount_price' => ['nullable', 'numeric', 'min:0'],
            'costPrice' => ['nullable', 'numeric', 'min:0'],
            'cost_price' => ['nullable', 'numeric', 'min:0'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'stock_qty' => ['nullable', 'integer', 'min:0'],
            'status' => ['nullable', 'string', 'max:30'],
        ]);

        $validated = $validator->validate();
        $id = isset($raw['id']) ? (int) $raw['id'] : null;
        $existing = $id ? Product::find($id) : null;

        $sellingPrice = (float) ($raw['price'] ?? $raw['selling_price'] ?? 0);
        $offerPrice = $raw['offer'] ?? $raw['discount_price'] ?? null;
        $costPrice = (float) ($raw['costPrice'] ?? $raw['buyingPrice'] ?? $raw['cost_price'] ?? 0);
        $stockQty = (int) ($raw['stock'] ?? $raw['stock_qty'] ?? 0);
        $division = (string) ($raw['productDivision'] ?? $raw['division'] ?? 'Dress');
        if (! in_array($division, ['Dress', 'Skincare'], true)) {
            $division = str_contains(strtolower((string) $raw['category']), 'skin') ? 'Skincare' : 'Dress';
        }

        $sku = trim((string) ($raw['sku'] ?? ''));
        if ($sku === '') {
            $sku = 'ALV-' . strtoupper(Str::random(6));
        }

        // Ensure unique SKU if creating or changing SKU
        $skuConflict = Product::where('sku', $sku)
            ->when($existing, fn ($q) => $q->where('id', '!=', $existing->id))
            ->exists();
        if ($skuConflict) {
            $sku .= '-' . strtoupper(Str::random(3));
        }

        $galleryImages = is_array($raw['galleryImages'] ?? null) ? $raw['galleryImages'] : [];
        if (! empty($raw['image']) && empty($galleryImages)) {
            $galleryImages = [(string) $raw['image']];
        } elseif (! empty($raw['image']) && ! in_array($raw['image'], $galleryImages, true)) {
            array_unshift($galleryImages, (string) $raw['image']);
        }

        $sizes = is_array($raw['selectedSizes'] ?? null)
            ? $raw['selectedSizes']
            : (is_array($raw['sizes'] ?? null) ? $raw['sizes'] : []);

        $extraAttrs = array_merge(is_array($existing?->attributes) ? $existing->attributes : [], [
            'image' => $raw['image'] ?? ($galleryImages[0] ?? ''),
            'subcategory' => $raw['subcategory'] ?? null,
            'mainDepartment' => $raw['mainDepartment'] ?? null,
            'shortDescription' => $raw['shortDescription'] ?? '',
            'buyingPrice' => $raw['buyingPrice'] ?? $costPrice,
            'damagedStock' => (int) ($raw['damagedStock'] ?? 0),
            'quarantineStock' => (int) ($raw['quarantineStock'] ?? 0),
            'galleryMeta' => $raw['galleryMeta'] ?? [],
            'videoUrl' => $raw['videoUrl'] ?? null,
            'stitching' => $raw['stitching'] ?? null,
            'fabric' => $raw['fabric'] ?? null,
            'printType' => $raw['printType'] ?? null,
            'fit' => $raw['fit'] ?? null,
            'sizeChartUrl' => $raw['sizeChartUrl'] ?? null,
            'selectedSizes' => $sizes,
            'sizeStock' => $raw['sizeStock'] ?? null,
            'designs' => $raw['designs'] ?? [],
            'material' => $raw['material'] ?? null,
            'plating' => $raw['plating'] ?? null,
            'stone' => $raw['stone'] ?? null,
            'setDetails' => $raw['setDetails'] ?? null,
            'volume' => $raw['volume'] ?? null,
            'expiryDate' => $raw['expiryDate'] ?? null,
            'batchNumber' => $raw['batchNumber'] ?? null,
            'usageInstructions' => $raw['usageInstructions'] ?? null,
            'shade' => $raw['shade'] ?? null,
            'finish' => $raw['finish'] ?? null,
            'supplier' => $raw['supplier'] ?? null,
            'isBestSeller' => (bool) ($raw['isBestSeller'] ?? false),
            'isNewArrival' => (bool) ($raw['isNewArrival'] ?? false),
            'isTrending' => (bool) ($raw['isTrending'] ?? false),
            'isRecommended' => (bool) ($raw['isRecommended'] ?? false),
            'homepageVisible' => (bool) ($raw['homepageVisible'] ?? ($raw['showOnWebsite'] ?? true)),
            'sortOrder' => (int) ($raw['sortOrder'] ?? 0),
            'soldCount' => (int) ($raw['soldCount'] ?? 0),
            'weeklySold' => (int) ($raw['weeklySold'] ?? 0),
            'frequentlyBoughtWith' => $raw['frequentlyBoughtWith'] ?? [],
            'relatedProductIds' => $raw['relatedProductIds'] ?? [],
            'colorVariants' => $raw['colorVariants'] ?? [],
            'seoTitle' => $raw['seoTitle'] ?? null,
            'seoDescription' => $raw['seoDescription'] ?? null,
            'seoKeywords' => $raw['seoKeywords'] ?? null,
            'imageAlt' => $raw['imageAlt'] ?? null,
            'storeId' => $raw['storeId'] ?? null,
            'warehouseStocks' => $raw['warehouseStocks'] ?? null,
            'variationGroup' => $raw['variationGroup'] ?? null,
        ]);

        $storeId = isset($raw['storeId']) && is_numeric($raw['storeId']) ? (int) $raw['storeId'] : $existing?->store_id;

        $payload = [
            'store_id' => $storeId,
            'sku' => $sku,
            'barcode' => $raw['barcode'] ?? $existing?->barcode,
            'name' => trim((string) $validated['name']),
            'slug' => $raw['slug'] ?? ($existing?->slug ?: (Str::slug($validated['name']) . '-' . strtolower(Str::random(4)))),
            'division' => $division,
            'category' => trim((string) $validated['category']),
            'brand' => $raw['brand'] ?? null,
            'short_description' => $raw['shortDescription'] ?? null,
            'description' => $raw['description'] ?? '',
            'cost_price' => $costPrice,
            'selling_price' => $sellingPrice,
            'discount_price' => ($offerPrice !== null && (float) $offerPrice > 0) ? (float) $offerPrice : null,
            'stock_qty' => $stockQty,
            'low_stock_threshold' => (int) ($raw['lowStockThreshold'] ?? $existing?->low_stock_threshold ?? 15),
            'sizes' => $sizes,
            'attributes' => $extraAttrs,
            'images' => $galleryImages,
            'ingredients' => $raw['ingredients'] ?? null,
            'skin_type' => $raw['skinType'] ?? null,
            'routine_step' => $raw['routineStep'] ?? null,
            'status' => $raw['status'] ?? 'Active',
            'show_on_website' => (bool) ($raw['showOnWebsite'] ?? true),
            'is_featured' => (bool) ($raw['isFeatured'] ?? false),
        ];

        $oldPrice = $existing ? (float) $existing->selling_price : null;
        $product = $existing ? tap($existing)->update($payload) : Product::create($payload);

        if ($existing && $oldPrice !== null && $oldPrice !== (float) $product->selling_price) {
            $history = SystemSetting::where('key', 'product_price_history')->value('value') ?? ['entries' => []];
            $entries = is_array($history['entries'] ?? null) ? $history['entries'] : [];
            array_unshift($entries, [
                'id' => 'PH-' . now()->timestamp . '-' . Str::random(3),
                'productId' => (int) $product->id,
                'productName' => $product->name,
                'sku' => $product->sku,
                'oldPrice' => $oldPrice,
                'newPrice' => (float) $product->selling_price,
                'changedBy' => $request->input('userName') ?? $request->user()?->name ?? 'Admin',
                'changedAt' => now()->toIso8601String(),
                'reason' => 'Catalog Update',
            ]);
            SystemSetting::updateOrCreate(
                ['key' => 'product_price_history'],
                ['section' => 'products', 'value' => ['entries' => array_slice($entries, 0, 300)], 'updated_by' => $request->user()?->name ?? 'Admin']
            );
        }

        $this->audit->record('products', $existing ? 'Product Updated' : 'Product Created', Product::class, $product->id, ['sku' => $product->sku], $request);

        return response()->json([
            'ok' => true,
            'product' => CatalogPosSerializer::productToFrontend($product->fresh()),
        ], $existing ? 200 : 201);
    }

    public function deleteFrontend(Request $request): JsonResponse
    {
        $data = $request->validate(['id' => ['required', 'integer', 'exists:products,id']]);
        $product = Product::findOrFail((int) $data['id']);
        $product->delete();
        $this->audit->record('products', 'Product Deleted', Product::class, $product->id, ['sku' => $product->sku], $request);

        return response()->json(['ok' => true]);
    }

    public function categories(): JsonResponse
    {
        $categories = ProductCategory::orderBy('sort_order')->orderBy('name')->get()
            ->map(fn (ProductCategory $c) => CatalogPosSerializer::categoryToFrontend($c))->values();

        return response()->json(['ok' => true, 'categories' => $categories]);
    }

    public function saveCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable'],
            'name' => ['required', 'string', 'max:120'],
            'division' => ['nullable', 'string', 'max:40'],
            'productDivision' => ['nullable', 'string', 'max:40'],
            'parentId' => ['nullable'],
            'image' => ['nullable', 'string', 'max:500'],
            'imageUrl' => ['nullable', 'string', 'max:500'],
            'sortOrder' => ['nullable', 'integer'],
            'isActive' => ['nullable', 'boolean'],
            'status' => ['nullable', 'string'],
        ]);

        $division = (string) ($data['productDivision'] ?? $data['division'] ?? 'Dress');
        if (! in_array($division, ['Dress', 'Skincare'], true)) {
            $division = 'Dress';
        }
        $isActive = array_key_exists('isActive', $data)
            ? (bool) $data['isActive']
            : (($data['status'] ?? 'Active') !== 'Inactive');

        $existing = isset($data['id']) && is_numeric($data['id']) ? ProductCategory::find((int) $data['id']) : null;
        $slug = Str::slug($data['name']);
        $conflict = ProductCategory::where('slug', $slug)
            ->when($existing, fn ($q) => $q->where('id', '!=', $existing->id))
            ->exists();
        if ($conflict) {
            $slug .= '-' . strtolower(Str::random(4));
        }

        $attrs = [
            'division' => $division,
            'name' => trim($data['name']),
            'slug' => $existing ? $existing->slug : $slug,
            'parent_id' => isset($data['parentId']) && is_numeric($data['parentId']) ? (int) $data['parentId'] : null,
            'image_url' => $data['imageUrl'] ?? $data['image'] ?? null,
            'sort_order' => (int) ($data['sortOrder'] ?? 0),
            'is_active' => $isActive,
        ];

        $category = $existing ? tap($existing)->update($attrs) : ProductCategory::create($attrs);

        return response()->json([
            'ok' => true,
            'category' => CatalogPosSerializer::categoryToFrontend($category->fresh()),
        ]);
    }

    public function deleteCategory(Request $request): JsonResponse
    {
        $data = $request->validate(['id' => ['required']]);
        if (is_numeric($data['id'])) {
            ProductCategory::where('id', (int) $data['id'])->delete();
        }

        return response()->json(['ok' => true]);
    }

    public function attributes(): JsonResponse
    {
        $groups = ProductAttributeDefinition::where('type', 'attribute_group')
            ->orderBy('sort_order')
            ->get()
            ->map(fn (ProductAttributeDefinition $a) => CatalogPosSerializer::attributeGroupToFrontend($a))
            ->values();

        return response()->json(['ok' => true, 'attributes' => $groups]);
    }

    public function saveAttributes(Request $request): JsonResponse
    {
        $data = $request->validate([
            'groups' => ['required', 'array'],
            'groups.*.name' => ['required', 'string', 'max:120'],
            'groups.*.code' => ['nullable', 'string', 'max:60'],
            'groups.*.values' => ['required', 'array'],
        ]);

        DB::transaction(function () use ($data): void {
            ProductAttributeDefinition::where('type', 'attribute_group')->delete();
            foreach ($data['groups'] as $idx => $grp) {
                ProductAttributeDefinition::create([
                    'type' => 'attribute_group',
                    'division' => $grp['division'] ?? 'All',
                    'name' => trim((string) $grp['name']),
                    'code' => strtoupper(trim((string) ($grp['code'] ?? substr($grp['name'], 0, 6)))),
                    'meta' => [
                        'values' => array_values(array_map('strval', $grp['values'])),
                        'usageCount' => (int) ($grp['usageCount'] ?? 0),
                    ],
                    'sort_order' => $idx + 1,
                    'is_active' => true,
                ]);
            }
        });

        $saved = ProductAttributeDefinition::where('type', 'attribute_group')
            ->orderBy('sort_order')
            ->get()
            ->map(fn (ProductAttributeDefinition $a) => CatalogPosSerializer::attributeGroupToFrontend($a))
            ->values();

        return response()->json(['ok' => true, 'attributes' => $saved]);
    }

    public function variants(): JsonResponse
    {
        $variants = ProductVariant::with('product')->latest()->get()
            ->map(fn (ProductVariant $v) => CatalogPosSerializer::variantToFrontend($v))->values();

        return response()->json(['ok' => true, 'variants' => $variants]);
    }

    public function saveVariants(Request $request): JsonResponse
    {
        $data = $request->validate([
            'variants' => ['required', 'array'],
            'variants.*.productId' => ['required', 'integer', 'exists:products,id'],
            'variants.*.sku' => ['required', 'string', 'max:80'],
            'variants.*.color' => ['nullable', 'string', 'max:60'],
            'variants.*.size' => ['nullable', 'string', 'max:40'],
            'variants.*.stock' => ['required', 'integer', 'min:0'],
            'variants.*.priceModifier' => ['nullable', 'numeric'],
        ]);

        DB::transaction(function () use ($data): void {
            $keptSkus = [];
            foreach ($data['variants'] as $row) {
                $sku = trim((string) $row['sku']);
                $keptSkus[] = $sku;
                ProductVariant::updateOrCreate(
                    ['sku' => $sku],
                    [
                        'product_id' => (int) $row['productId'],
                        'barcode' => $row['barcode'] ?? null,
                        'size' => $row['size'] ?? null,
                        'color' => $row['color'] ?? null,
                        'price_override' => $row['priceModifier'] ?? 0,
                        'stock_qty' => (int) $row['stock'],
                        'is_active' => true,
                    ]
                );
            }
            if (! empty($keptSkus)) {
                ProductVariant::whereNotIn('sku', $keptSkus)->delete();
            } else {
                ProductVariant::query()->delete();
            }
        });

        return $this->variants();
    }

    public function saveBrands(Request $request): JsonResponse
    {
        $data = $request->validate(['brands' => ['required', 'array']]);
        SystemSetting::updateOrCreate(
            ['key' => 'product_brands'],
            ['section' => 'products', 'value' => ['brands' => $data['brands']], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'brands' => $data['brands']]);
    }

    public function saveBundles(Request $request): JsonResponse
    {
        $data = $request->validate(['bundles' => ['required', 'array']]);
        SystemSetting::updateOrCreate(
            ['key' => 'product_bundles'],
            ['section' => 'products', 'value' => ['bundles' => $data['bundles']], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'bundles' => $data['bundles']]);
    }

    public function saveSizeGuides(Request $request): JsonResponse
    {
        $data = $request->validate(['sizeGuides' => ['required', 'array']]);
        SystemSetting::updateOrCreate(
            ['key' => 'product_size_guides'],
            ['section' => 'products', 'value' => ['guides' => $data['sizeGuides']], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'sizeGuides' => $data['sizeGuides']]);
    }

    public function savePriceHistory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'record' => ['required', 'array'],
        ]);

        $current = SystemSetting::where('key', 'product_price_history')->value('value') ?? ['entries' => []];
        $entries = is_array($current['entries'] ?? null) ? $current['entries'] : [];
        array_unshift($entries, $data['record']);
        $entries = array_slice($entries, 0, 300);

        SystemSetting::updateOrCreate(
            ['key' => 'product_price_history'],
            ['section' => 'products', 'value' => ['entries' => $entries], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'priceHistory' => $entries]);
    }

    public function moderateReview(Request $request, CustomerReview $review): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:Pending,Approved,Rejected']]);
        $review->update(['status' => $data['status']]);

        return response()->json(['ok' => true, 'review' => $review->fresh()]);
    }
}
