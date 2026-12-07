<?php

namespace App\Services;

use App\Models\CashierSession;
use App\Models\OrderExchange;
use App\Models\PosHeldBill;
use App\Models\Product;
use App\Models\ProductAttributeDefinition;
use App\Models\ProductCategory;
use App\Models\ProductVariant;
use App\Models\Purchase;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StoreTransfer;
use App\Models\Supplier;

class CatalogPosSerializer
{
    public static function productToFrontend(Product $p): array
    {
        $attrs = is_array($p->attributes) ? $p->attributes : [];
        $images = is_array($p->images) ? $p->images : [];
        $primaryImage = $attrs['image'] ?? ($images[0] ?? '');

        return [
            'id' => (int) $p->id,
            'name' => $p->name,
            'category' => $p->category,
            'subcategory' => $attrs['subcategory'] ?? null,
            'mainDepartment' => $attrs['mainDepartment'] ?? null,
            'sku' => $p->sku,
            'barcode' => $p->barcode,
            'slug' => $p->slug,
            'description' => $p->description ?? '',
            'shortDescription' => $p->short_description ?? ($attrs['shortDescription'] ?? ''),
            'price' => (float) $p->selling_price,
            'offer' => (float) ($p->discount_price ?? 0),
            'stock' => (int) $p->stock_qty,
            'lowStockThreshold' => (int) ($p->low_stock_threshold ?? 15),
            'damagedStock' => (int) ($attrs['damagedStock'] ?? 0),
            'quarantineStock' => (int) ($attrs['quarantineStock'] ?? 0),
            'costPrice' => (float) $p->cost_price,
            'buyingPrice' => (float) ($attrs['buyingPrice'] ?? $p->cost_price),
            'image' => $primaryImage,
            'galleryImages' => $images,
            'galleryMeta' => $attrs['galleryMeta'] ?? [],
            'videoUrl' => $attrs['videoUrl'] ?? null,
            'status' => $p->status,
            'stitching' => $attrs['stitching'] ?? null,
            'fabric' => $attrs['fabric'] ?? null,
            'printType' => $attrs['printType'] ?? null,
            'fit' => $attrs['fit'] ?? null,
            'sizeChartUrl' => $attrs['sizeChartUrl'] ?? null,
            'sizes' => is_array($p->sizes) ? $p->sizes : [],
            'selectedSizes' => $attrs['selectedSizes'] ?? (is_array($p->sizes) ? $p->sizes : []),
            'sizeStock' => $attrs['sizeStock'] ?? null,
            'designs' => $attrs['designs'] ?? [],
            'material' => $attrs['material'] ?? null,
            'plating' => $attrs['plating'] ?? null,
            'stone' => $attrs['stone'] ?? null,
            'setDetails' => $attrs['setDetails'] ?? null,
            'brand' => $p->brand,
            'ingredients' => $p->ingredients,
            'skinType' => $p->skin_type,
            'routineStep' => $p->routine_step,
            'volume' => $attrs['volume'] ?? null,
            'expiryDate' => $attrs['expiryDate'] ?? null,
            'batchNumber' => $attrs['batchNumber'] ?? null,
            'usageInstructions' => $attrs['usageInstructions'] ?? null,
            'shade' => $attrs['shade'] ?? null,
            'finish' => $attrs['finish'] ?? null,
            'supplier' => $attrs['supplier'] ?? null,
            'showOnWebsite' => (bool) $p->show_on_website,
            'productDivision' => $p->division,
            'isFeatured' => (bool) $p->is_featured,
            'isBestSeller' => (bool) ($attrs['isBestSeller'] ?? false),
            'isNewArrival' => (bool) ($attrs['isNewArrival'] ?? false),
            'isTrending' => (bool) ($attrs['isTrending'] ?? false),
            'isRecommended' => (bool) ($attrs['isRecommended'] ?? false),
            'homepageVisible' => (bool) ($attrs['homepageVisible'] ?? $p->show_on_website),
            'sortOrder' => (int) ($attrs['sortOrder'] ?? 0),
            'soldCount' => (int) ($attrs['soldCount'] ?? 0),
            'weeklySold' => (int) ($attrs['weeklySold'] ?? 0),
            'frequentlyBoughtWith' => $attrs['frequentlyBoughtWith'] ?? [],
            'relatedProductIds' => $attrs['relatedProductIds'] ?? [],
            'colorVariants' => $attrs['colorVariants'] ?? [],
            'seoTitle' => $attrs['seoTitle'] ?? null,
            'seoDescription' => $attrs['seoDescription'] ?? null,
            'seoKeywords' => $attrs['seoKeywords'] ?? null,
            'imageAlt' => $attrs['imageAlt'] ?? null,
            'storeId' => $p->store_id ? (string) $p->store_id : ($attrs['storeId'] ?? null),
            'warehouseStocks' => $attrs['warehouseStocks'] ?? null,
            'variationGroup' => $attrs['variationGroup'] ?? null,
            'createdAt' => $p->created_at?->toIso8601String(),
            'updatedAt' => $p->updated_at?->toIso8601String(),
        ];
    }

    public static function categoryToFrontend(ProductCategory $c): array
    {
        return [
            'id' => (string) $c->id,
            'name' => $c->name,
            'slug' => $c->slug,
            'division' => $c->division,
            'productDivision' => $c->division,
            'parentId' => $c->parent_id ? (string) $c->parent_id : null,
            'image' => $c->image_url,
            'imageUrl' => $c->image_url,
            'sortOrder' => (int) $c->sort_order,
            'isActive' => (bool) $c->is_active,
            'status' => $c->is_active ? 'Active' : 'Inactive',
        ];
    }

    public static function variantToFrontend(ProductVariant $v): array
    {
        return [
            'id' => (int) $v->id,
            'productId' => (int) $v->product_id,
            'productName' => $v->product?->name ?? '',
            'color' => $v->color ?? '',
            'size' => $v->size ?? '',
            'sku' => $v->sku,
            'barcode' => $v->barcode,
            'stock' => (int) $v->stock_qty,
            'priceModifier' => (float) ($v->price_override ?? 0),
        ];
    }

    public static function movementToFrontend(StockMovement $m): array
    {
        $typeMap = [
            'Adjustment' => 'Adjustment',
            'Audit' => 'Audit',
            'Order Sale' => 'Order Deduct',
            'Order Cancel Restock' => 'Cancel Restock',
            'Transfer Out' => 'Transfer Out',
            'Transfer In' => 'Transfer In',
            'POS Sale' => 'POS Deduct',
            'Purchase In' => 'Stock In',
            'POS Exchange In' => 'Exchange Quarantine',
            'POS Exchange Out' => 'Exchange Replacement',
        ];

        return [
            'id' => 'SM-' . $m->id,
            'productId' => (int) $m->product_id,
            'productName' => $m->product?->name ?? '',
            'sku' => $m->product?->sku ?? '',
            'type' => $typeMap[$m->type] ?? $m->type,
            'qtyDelta' => (int) $m->quantity_delta,
            'previousStock' => (int) $m->balance_after - (int) $m->quantity_delta,
            'newStock' => (int) $m->balance_after,
            'referenceId' => $m->reference_id ? (string) $m->reference_id : null,
            'location' => 'Main Warehouse',
            'staffName' => $m->actor_name ?? 'Admin',
            'note' => $m->notes,
            'timestamp' => $m->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function transferToFrontend(StoreTransfer $t): array
    {
        $statusMap = [
            'Requested' => 'Pending',
            'In Transit' => 'In Transit',
            'Received' => 'Completed',
            'Cancelled' => 'Cancelled',
        ];

        return [
            'id' => $t->transfer_no ?: ('TRF-' . $t->id),
            'dbId' => (int) $t->id,
            'date' => $t->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'transferMode' => 'Warehouse Transfer',
            'fromLocation' => $t->fromStore?->name ?? 'Central Office Warehouse',
            'toLocation' => $t->toStore?->name ?? 'Showroom Outlet',
            'items' => is_array($t->items) ? $t->items : [],
            'status' => $statusMap[$t->status] ?? $t->status,
            'note' => $t->notes,
            'createdBy' => $t->created_by ?? 'Admin',
        ];
    }

    public static function storeToFrontend(Store $s): array
    {
        return [
            'id' => (string) $s->id,
            'code' => $s->code,
            'name' => $s->name,
            'type' => $s->type,
            'phone' => $s->phone ?? '',
            'address' => $s->address ?? '',
            'currency' => $s->currency ?? 'BDT',
            'isDefault' => (bool) $s->is_default,
            'brandColors' => $s->brand_colors,
        ];
    }

    public static function supplierToFrontend(Supplier $s): array
    {
        return [
            'id' => (int) $s->id,
            'code' => $s->code,
            'name' => $s->name,
            'companyName' => $s->name,
            'contactPerson' => $s->email ?: '',
            'phone' => $s->phone ?? '',
            'email' => $s->email ?? '',
            'category' => $s->division ?: 'Fabrics',
            'address' => $s->address ?? '',
            'division' => $s->division ?? 'Dress',
            'balance' => (float) $s->balance,
            'totalPurchased' => (float) $s->purchases()->sum('total_amount'),
            'dueBalance' => (float) $s->balance,
            'status' => $s->status ?? 'Active',
        ];
    }

    public static function purchaseToFrontend(Purchase $p): array
    {
        $firstItem = $p->items->first();
        $totalQty = (int) $p->items->sum('qty');

        return [
            'id' => (int) $p->id,
            'poNumber' => $p->purchase_no,
            'invoiceNo' => $p->purchase_no,
            'supplierId' => $p->supplier_id ? (int) $p->supplier_id : 0,
            'supplierName' => $p->supplier?->name ?? 'Supplier',
            'division' => $p->division,
            'date' => $p->purchased_at?->format('Y-m-d') ?? $p->created_at?->format('Y-m-d'),
            'itemName' => $firstItem?->product_name ?? ($p->notes ?: 'Stock Purchase'),
            'quantity' => $totalQty > 0 ? $totalQty : 1,
            'subtotal' => (float) $p->subtotal,
            'discount' => (float) $p->discount,
            'totalAmount' => (float) $p->total_amount,
            'totalCost' => (float) $p->total_amount,
            'paidAmount' => (float) $p->paid_amount,
            'dueAmount' => (float) $p->due_amount,
            'status' => $p->status,
            'note' => $p->notes,
            'items' => $p->items->map(fn ($it) => [
                'productId' => $it->product_id ? (int) $it->product_id : null,
                'name' => $it->product_name,
                'sku' => $it->sku,
                'size' => $it->size,
                'qty' => (int) $it->qty,
                'costPrice' => (float) $it->unit_cost,
                'total' => (float) $it->line_total,
            ])->values()->all(),
        ];
    }

    public static function cashierSessionToFrontend(CashierSession $s): array
    {
        return [
            'id' => $s->session_no,
            'dbId' => (int) $s->id,
            'storeId' => $s->store_id ? (string) $s->store_id : null,
            'staffName' => $s->staff_name,
            'staffType' => $s->staff_type ?? 'Cashier',
            'cashierRole' => $s->cashier_role ?? 'POS Cashier',
            'shiftLabel' => $s->shift_label ?? 'Regular Shift',
            'openedAt' => $s->opened_at?->toIso8601String() ?? now()->toIso8601String(),
            'closedAt' => $s->closed_at?->toIso8601String(),
            'openingCash' => (float) $s->opening_cash,
            'expectedCash' => (float) $s->expected_cash,
            'closingCash' => $s->closing_cash !== null ? (float) $s->closing_cash : null,
            'cashDeposits' => is_array($s->cash_deposits) ? $s->cash_deposits : [],
            'adjustments' => is_array($s->adjustments) ? $s->adjustments : [],
            'soldOrderIds' => is_array($s->sold_order_ids) ? $s->sold_order_ids : [],
            'status' => $s->status === 'Closed' ? 'Closed' : 'Open',
        ];
    }

    public static function heldBillToFrontend(PosHeldBill $b): array
    {
        $items = is_array($b->items) ? $b->items : [];
        $subtotal = array_reduce($items, fn ($sum, $it) => $sum + ((float) ($it['price'] ?? 0) * (int) ($it['qty'] ?? 1)), 0.0);
        $discount = (float) ($b->discount ?? 0);

        return [
            'id' => $b->bill_ref,
            'dbId' => (int) $b->id,
            'heldAt' => $b->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'cashier' => 'Counter Desk',
            'customerName' => $b->customer_name ?? 'Walk-in',
            'customerPhone' => $b->customer_phone ?? '',
            'items' => $items,
            'discountPercent' => 'custom',
            'customDiscount' => $discount,
            'subtotal' => $subtotal,
            'total' => max(0.0, $subtotal - $discount),
            'note' => $b->note,
        ];
    }

    public static function exchangeToFrontend(OrderExchange $ex): array
    {
        $origItems = is_array($ex->returned_items) ? $ex->returned_items : [];
        $repItems = is_array($ex->replacement_items) ? $ex->replacement_items : [];

        return [
            'id' => (int) $ex->id,
            'exchangeNumber' => $ex->exchange_code,
            'orderId' => (string) ($ex->originalOrder?->order_number ?? $ex->original_order_id),
            'originalOrderId' => (string) ($ex->originalOrder?->order_number ?? $ex->original_order_id),
            'replacementOrderId' => $ex->replacement_order_id ? (int) $ex->replacement_order_id : null,
            'customer' => $ex->originalOrder?->customer_name ?? ($ex->customer?->name ?? 'Customer'),
            'phone' => $ex->originalOrder?->customer_phone ?? ($ex->customer?->phone ?? ''),
            'oldDress' => collect($origItems)->pluck('name')->filter()->implode(', '),
            'newDress' => collect($repItems)->pluck('name')->filter()->implode(', '),
            'charge' => (float) $ex->delivery_fee,
            'priceDifference' => (float) $ex->price_difference,
            'status' => $ex->status === 'Exchange Completed' ? 'Completed' : ($ex->status ?: 'Requested'),
            'twoWayStatus' => $ex->status,
            'originalTotal' => (float) $ex->original_total,
            'replacementTotal' => (float) $ex->replacement_total,
            'originalItems' => $origItems,
            'replacementItems' => $repItems,
            'note' => $ex->reason,
            'createdAt' => $ex->created_at?->toIso8601String(),
            'updatedAt' => $ex->updated_at?->toIso8601String(),
        ];
    }

    public static function attributeGroupToFrontend(ProductAttributeDefinition $attr): array
    {
        $meta = is_array($attr->meta) ? $attr->meta : [];

        return [
            'id' => 'attr-' . $attr->id,
            'dbId' => (int) $attr->id,
            'name' => $attr->name,
            'code' => $attr->code ?: strtoupper(substr($attr->name, 0, 6)),
            'type' => $attr->type,
            'division' => $attr->division,
            'values' => is_array($meta['values'] ?? null) ? $meta['values'] : [],
            'usageCount' => (int) ($meta['usageCount'] ?? 0),
        ];
    }
}
