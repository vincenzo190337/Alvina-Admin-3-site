<?php

namespace App\Livewire;

use App\Models\Product;
use App\Models\ShowroomSale;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Livewire\Component;

class PosTerminal extends Component
{
    public string $search = '';
    public ?int $storeId = null;
    public string $customerName = '';
    public string $customerPhone = '';
    public string $paymentMethod = 'Cash';
    public float $discount = 0;
    public array $cart = [];
    public string $message = '';
    public string $error = '';

    public function addItem(int $productId): void
    {
        $this->error = '';
        $product = Product::find($productId);
        if (! $product || $product->stock_qty < 1) {
            $this->error = 'Selected item is out of stock.';
            return;
        }

        $key = (string) $product->id;
        $price = (float) ($product->discount_price ?: $product->selling_price);
        if (isset($this->cart[$key])) {
            if ($this->cart[$key]['quantity'] + 1 > $product->stock_qty) {
                $this->error = "Insufficient stock for {$product->name}.";
                return;
            }
            $this->cart[$key]['quantity']++;
        } else {
            $this->cart[$key] = [
                'product_id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'unit_price' => $price,
                'quantity' => 1,
            ];
        }
    }

    public function incrementItem(string $key): void
    {
        if (! isset($this->cart[$key])) {
            return;
        }
        $product = Product::find((int) $this->cart[$key]['product_id']);
        if ($product && $this->cart[$key]['quantity'] + 1 <= $product->stock_qty) {
            $this->cart[$key]['quantity']++;
        } else {
            $this->error = 'Maximum available stock reached.';
        }
    }

    public function decrementItem(string $key): void
    {
        if (! isset($this->cart[$key])) {
            return;
        }
        if ($this->cart[$key]['quantity'] <= 1) {
            unset($this->cart[$key]);
        } else {
            $this->cart[$key]['quantity']--;
        }
    }

    public function removeItem(string $key): void
    {
        unset($this->cart[$key]);
    }

    public function holdCurrentBill(): void
    {
        $this->error = '';
        if (empty($this->cart)) {
            $this->error = 'Add items before holding a bill.';
            return;
        }

        $setting = SystemSetting::firstOrNew(['key' => 'showroom_held_bills']);
        $setting->section = 'showroom';
        $bills = is_array($setting->value['items'] ?? null) ? $setting->value['items'] : [];
        $bills[] = [
            'id' => 'HOLD-' . strtoupper(Str::random(6)),
            'store_id' => $this->storeId,
            'customer_name' => $this->customerName ?: 'Walk-in Customer',
            'customer_phone' => $this->customerPhone ?: null,
            'items' => array_values($this->cart),
            'discount' => $this->discount,
            'held_at' => now()->toIso8601String(),
        ];
        $setting->value = ['items' => $bills];
        $setting->save();

        $this->reset(['cart', 'customerName', 'customerPhone', 'discount']);
        $this->message = 'Bill parked in Held Bills.';
    }

    public function completeSale(): void
    {
        $this->error = '';
        $this->message = '';

        if (empty($this->cart)) {
            $this->error = 'Add at least one item to complete POS checkout.';
            return;
        }

        try {
            DB::transaction(function (): void {
                $subtotal = 0.0;
                $lines = [];
                foreach ($this->cart as $line) {
                    $product = Product::lockForUpdate()->findOrFail((int) $line['product_id']);
                    $qty = (int) $line['quantity'];
                    if ($product->stock_qty < $qty) {
                        throw new \RuntimeException("Insufficient stock for {$product->name}.");
                    }
                    $before = (int) $product->stock_qty;
                    $product->decrement('stock_qty', $qty);
                    $subtotal += ((float) $line['unit_price']) * $qty;
                    $lines[] = $line;

                    StockMovement::create([
                        'product_id' => $product->id,
                        'store_id' => $this->storeId,
                        'type' => 'Sale',
                        'quantity_change' => -$qty,
                        'before_qty' => $before,
                        'after_qty' => $before - $qty,
                        'reference_type' => ShowroomSale::class,
                        'note' => 'POS Terminal sale',
                        'performed_by' => auth()->user()?->name ?? 'Cashier',
                    ]);
                }

                $total = max(0, $subtotal - $this->discount);
                $sale = ShowroomSale::create([
                    'invoice_no' => 'POS-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
                    'store_id' => $this->storeId,
                    'customer_name' => $this->customerName ?: 'Walk-in Customer',
                    'customer_phone' => $this->customerPhone ?: null,
                    'items' => $lines,
                    'subtotal' => $subtotal,
                    'discount' => $this->discount,
                    'total_amount' => $total,
                    'paid_amount' => $total,
                    'payment_method' => $this->paymentMethod,
                    'cashier_name' => auth()->user()?->name ?? 'Cashier',
                    'sold_at' => now(),
                ]);

                $this->message = "Invoice {$sale->invoice_no} completed (৳" . number_format($total, 0) . ').';
            });

            $this->reset(['cart', 'customerName', 'customerPhone', 'discount']);
        } catch (\RuntimeException $e) {
            $this->error = $e->getMessage();
        }
    }

    public function render()
    {
        $query = Product::where('status', 'Active')->where('stock_qty', '>', 0);
        if (trim($this->search) !== '') {
            $s = trim($this->search);
            $query->where(fn ($q) => $q->where('name', 'like', "%{$s}%")->orWhere('sku', 'like', "%{$s}%")->orWhere('barcode', 'like', "%{$s}%"));
        }

        return view('livewire.pos-terminal', [
            'products' => $query->orderBy('name')->take(16)->get(),
            'stores' => Store::where('is_active', true)->get(),
        ]);
    }
}
