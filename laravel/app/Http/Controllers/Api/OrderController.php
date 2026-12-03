<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Order::query()->latest();
        if ($request->filled('division')) {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->filled('status')) {
            $query->where('status', (string) $request->input('status'));
        }
        if ($request->filled('search')) {
            $q = (string) $request->input('search');
            $query->where(fn ($sub) => $sub
                ->where('order_number', 'like', "%{$q}%")
                ->orWhere('customer_name', 'like', "%{$q}%")
                ->orWhere('customer_phone', 'like', "%{$q}%"));
        }

        return response()->json($query->paginate(25));
    }

    public function updateStatus(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'max:40'],
            'courier_name' => ['nullable', 'string', 'max:60'],
            'tracking_code' => ['nullable', 'string', 'max:100'],
        ]);

        $order->update($data);

        return response()->json(['ok' => true, 'order' => $order->fresh()]);
    }

    public function destroy(Order $order): JsonResponse
    {
        $order->delete();
        return response()->json(['ok' => true, 'softDeleted' => true]);
    }
}
