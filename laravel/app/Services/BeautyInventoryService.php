<?php

namespace App\Services;

use App\Models\BeautyBooking;
use App\Models\ParlourService;
use App\Models\ParlourServiceConsumable;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class BeautyInventoryService
{
    public function summary(): array
    {
        $products = Product::where(function ($q): void {
            $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true);
        })->get();

        $lowStock = $products->filter(fn (Product $p) => (int) $p->stock_qty <= (int) ($p->low_stock_threshold ?? 5));
        $expiringSoon = $products->filter(fn (Product $p) => $p->expiry_date !== null && $p->expiry_date->lte(now()->addDays(30)));

        return [
            'total_products' => $products->count(),
            'low_stock_count' => $lowStock->count(),
            'expiring_count' => $expiringSoon->count(),
            'stock_valuation' => round((float) $products->sum(fn (Product $p) => (float) $p->cost_price * max(0, (int) $p->stock_qty)), 2),
            'low_stock_items' => $lowStock->values(),
            'expiring_items' => $expiringSoon->values(),
        ];
    }

    public function storeProduct(array $data): Product
    {
        return DB::transaction(function () use ($data): Product {
            $name = trim((string) $data['name']);
            $sku = trim((string) ($data['sku'] ?? 'BP-SKU-' . strtoupper(Str::random(6))));
            $initialQty = max(0, (int) ($data['stock_qty'] ?? 0));

            $product = Product::create([
                'store_id' => $data['store_id'] ?? null,
                'sku' => $sku,
                'barcode' => $data['barcode'] ?? null,
                'batch_number' => $data['batch_number'] ?? null,
                'expiry_date' => $data['expiry_date'] ?? null,
                'name' => $name,
                'slug' => Str::slug($name) . '-' . strtolower(Str::random(4)),
                'division' => 'Beauty Parlour',
                'parlour_consumable' => (bool) ($data['parlour_consumable'] ?? true),
                'category' => $data['category'] ?? 'Consumables',
                'brand' => $data['brand'] ?? 'ALVINA Studio',
                'short_description' => $data['short_description'] ?? null,
                'cost_price' => max(0, (float) ($data['cost_price'] ?? 0)),
                'selling_price' => max(0, (float) ($data['selling_price'] ?? 0)),
                'stock_qty' => $initialQty,
                'unit_label' => $data['unit_label'] ?? 'pcs',
                'low_stock_threshold' => max(1, (int) ($data['low_stock_threshold'] ?? 5)),
                'status' => $data['status'] ?? 'Active',
                'show_on_website' => (bool) ($data['show_on_website'] ?? false),
            ]);

            if ($initialQty > 0) {
                StockMovement::create([
                    'product_id' => $product->id,
                    'type' => 'Beauty Stock In',
                    'quantity_delta' => $initialQty,
                    'balance_after' => $initialQty,
                    'reference_type' => 'Product',
                    'reference_id' => $product->id,
                    'actor_name' => $data['actor_name'] ?? 'Admin',
                    'notes' => 'Initial Beauty Parlour product stock entry',
                ]);
            }

            return $product;
        });
    }

    public function adjustStock(int $productId, int $delta, string $type, string $actor, ?string $notes = null, ?string $referenceType = null, ?int $referenceId = null): Product
    {
        if ($delta === 0) {
            throw new RuntimeException('Stock adjustment quantity cannot be zero.');
        }

        return DB::transaction(function () use ($productId, $delta, $type, $actor, $notes, $referenceType, $referenceId): Product {
            $product = Product::where('id', $productId)->lockForUpdate()->firstOrFail();
            $nextBalance = ((int) $product->stock_qty) + $delta;
            if ($nextBalance < 0) {
                throw new RuntimeException("Insufficient stock for {$product->name}. Available: {$product->stock_qty}, requested change: {$delta}.");
            }

            $product->update(['stock_qty' => $nextBalance]);

            StockMovement::create([
                'product_id' => $product->id,
                'type' => $type,
                'quantity_delta' => $delta,
                'balance_after' => $nextBalance,
                'reference_type' => $referenceType ?? 'BeautyInventory',
                'reference_id' => $referenceId,
                'actor_name' => $actor,
                'notes' => $notes ?? "{$type} ({$delta})",
            ]);

            return $product->fresh();
        });
    }

    public function saveServiceConsumable(int $serviceId, int $productId, float $qtyPerService, string $unit = 'pcs', bool $autoDeduct = true): ParlourServiceConsumable
    {
        if ($qtyPerService <= 0) {
            throw new RuntimeException('Consumable quantity per service must be greater than zero.');
        }

        ParlourService::findOrFail($serviceId);
        Product::findOrFail($productId);

        return ParlourServiceConsumable::updateOrCreate(
            ['parlour_service_id' => $serviceId, 'product_id' => $productId],
            ['qty_per_service' => $qtyPerService, 'unit' => $unit, 'auto_deduct' => $autoDeduct]
        );
    }

    public function deductConsumablesForBooking(BeautyBooking $booking, string $actor = 'System'): array
    {
        $serviceIds = [];
        if ($booking->parlour_service_id) {
            $serviceIds[] = (int) $booking->parlour_service_id;
        }
        if (is_array($booking->service_ids) && count($booking->service_ids) > 0) {
            $matched = ParlourService::whereIn('frontend_id', $booking->service_ids)
                ->orWhereIn('id', array_filter($booking->service_ids, 'is_numeric'))
                ->pluck('id')
                ->all();
            $serviceIds = array_values(array_unique(array_merge($serviceIds, $matched)));
        }

        if (count($serviceIds) === 0) {
            return [];
        }

        // Prevent duplicate deduction for same booking
        if (StockMovement::where('reference_type', 'BeautyBooking')->where('reference_id', $booking->id)->exists()) {
            return [];
        }

        $rules = ParlourServiceConsumable::whereIn('parlour_service_id', $serviceIds)
            ->where('auto_deduct', true)
            ->get();

        $deductions = [];
        foreach ($rules as $rule) {
            $qty = max(1, (int) ceil((float) $rule->qty_per_service));
            $product = $this->adjustStock(
                (int) $rule->product_id,
                -$qty,
                'Beauty Service Consumable',
                $actor,
                "Auto-deducted for booking {$booking->booking_code}",
                'BeautyBooking',
                $booking->id
            );
            $deductions[] = [
                'product_id' => $product->id,
                'name' => $product->name,
                'deducted' => $qty,
                'balance_after' => $product->stock_qty,
            ];
        }

        return $deductions;
    }
}
