<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Services\StoreSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExternalV1Controller extends Controller
{
    public function __construct(private readonly StoreSyncService $sync)
    {
    }

    public function products(): JsonResponse
    {
        return response()->json([
            'data' => Product::where('status', 'Active')->latest()->paginate(50),
        ]);
    }

    public function orders(): JsonResponse
    {
        return response()->json([
            'data' => Order::latest()->paginate(50),
        ]);
    }

    public function createOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:300'],
            'division' => ['nullable', 'string', 'in:Dress,Skincare'],
            'paymentMethod' => ['nullable', 'string', 'max:40'],
            'deliveryFee' => ['nullable', 'numeric', 'min:0'],
            'items' => ['required', 'array', 'min:1'],
        ]);

        $order = $this->sync->ingestExternalOrder($validated);

        return response()->json([
            'ok' => true,
            'order' => $order,
        ], 201);
    }
}
