<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StoreSyncService
{
    public function ingestExternalOrder(array $payload): Order
    {
        return DB::transaction(function () use ($payload): Order {
            $phone = (string) ($payload['phone'] ?? '');
            $customer = Customer::firstOrCreate(
                ['phone' => $phone],
                [
                    'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                    'name' => (string) ($payload['customer'] ?? 'Guest Customer'),
                    'address' => (string) ($payload['address'] ?? ''),
                ]
            );

            $subtotal = 0;
            $items = is_array($payload['items'] ?? null) ? $payload['items'] : [];
            $resolvedItems = [];

            foreach ($items as $item) {
                $product = Product::find($item['productId'] ?? 0);
                $qty = max(1, (int) ($item['qty'] ?? 1));
                $unit = $product ? (float) ($product->discount_price ?: $product->selling_price) : (float) ($item['price'] ?? 0);
                $lineTotal = $unit * $qty;
                $subtotal += $lineTotal;

                $resolvedItems[] = [
                    'product_id' => $product?->id,
                    'product_name' => $product?->name ?? (string) ($item['name'] ?? 'Boutique Item'),
                    'sku' => $product?->sku,
                    'size' => (string) ($item['size'] ?? ''),
                    'quantity' => $qty,
                    'unit_price' => $unit,
                    'line_total' => $lineTotal,
                ];
            }

            $deliveryFee = (float) ($payload['deliveryFee'] ?? 80);
            $order = Order::create([
                'order_number' => 'WEB-' . strtoupper(Str::random(7)),
                'customer_id' => $customer->id,
                'customer_name' => $customer->name,
                'customer_phone' => $phone,
                'shipping_address' => (string) ($payload['address'] ?? ''),
                'division' => (string) ($payload['division'] ?? 'Dress'),
                'source' => 'Website',
                'status' => 'Pending',
                'payment_method' => (string) ($payload['paymentMethod'] ?? 'COD'),
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'total_amount' => $subtotal + $deliveryFee,
            ]);

            foreach ($resolvedItems as $ri) {
                OrderItem::create(array_merge($ri, ['order_id' => $order->id]));
            }

            $customer->increment('total_orders');

            return $order->load('customer');
        });
    }
}
