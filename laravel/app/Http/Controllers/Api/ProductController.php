<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::query()->latest();
        if ($request->filled('division')) {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->boolean('low_stock')) {
            $query->whereColumn('stock_qty', '<=', 'low_stock_threshold');
        }

        return response()->json($query->paginate(30));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sku' => ['required', 'string', 'max:80', 'unique:products,sku'],
            'name' => ['required', 'string', 'max:180'],
            'division' => ['required', 'string', 'in:Dress,Skincare'],
            'category' => ['required', 'string', 'max:100'],
            'cost_price' => ['numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'stock_qty' => ['integer', 'min:0'],
        ]);

        $product = Product::create($data);

        return response()->json(['ok' => true, 'product' => $product], 201);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $product->update($request->only(['name', 'category', 'cost_price', 'selling_price', 'discount_price', 'stock_qty', 'status']));
        return response()->json(['ok' => true, 'product' => $product->fresh()]);
    }
}
