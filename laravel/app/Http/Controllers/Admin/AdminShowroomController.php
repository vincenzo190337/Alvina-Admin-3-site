<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ShowroomSale;
use App\Models\Store;
use App\Models\StoreTransfer;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class AdminShowroomController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index()
    {
        return view('admin.showroom.index', [
            'sales' => ShowroomSale::with('store')->latest()->paginate(25),
            'stores' => Store::orderBy('name')->get(),
            'products' => Product::where('status', 'Active')->where('stock_qty', '>', 0)->orderBy('name')->get(),
        ]);
    }

    public function terminal()
    {
        return view('admin.showroom.terminal', [
            'stores' => Store::where('is_active', true)->orderBy('name')->get(),
            'products' => Product::where('status', 'Active')->where('stock_qty', '>', 0)->orderBy('name')->get(),
            'heldBills' => SystemSetting::where('key', 'pos_held_bills')->value('value')['bills'] ?? [],
        ]);
    }

    public function salesHistory()
    {
        return view('admin.showroom.sales', [
            'sales' => ShowroomSale::with('store')->latest()->paginate(30),
        ]);
    }

    public function showSale(ShowroomSale $sale)
    {
        return view('admin.showroom.sale-show', [
            'sale' => $sale->load('store'),
        ]);
    }

    public function receipt(ShowroomSale $sale)
    {
        return view('admin.showroom.receipt', [
            'sale' => $sale->load('store'),
        ]);
    }

    public function holdBill(Request $request)
    {
        $data = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:120'],
            'items' => ['required', 'array', 'min:1'],
        ]);

        $setting = SystemSetting::firstOrNew(['key' => 'pos_held_bills']);
        $setting->section = 'showroom';
        $bills = is_array($setting->value['bills'] ?? null) ? $setting->value['bills'] : [];
        $bills[] = [
            'id' => (string) Str::uuid(),
            'customer_name' => $data['customer_name'] ?? 'Walk-in',
            'items' => $data['items'],
            'held_at' => now()->toIso8601String(),
            'cashier' => $request->user()?->name ?? 'Cashier',
        ];
        $setting->value = ['bills' => $bills];
        $setting->updated_by = $request->user()?->name ?? 'Cashier';
        $setting->save();

        return back()->with('success', 'POS bill placed on hold.');
    }

    public function heldBills()
    {
        return view('admin.showroom.held-bills', [
            'bills' => SystemSetting::where('key', 'pos_held_bills')->value('value')['bills'] ?? [],
        ]);
    }

    public function resumeHeldBill(string $id)
    {
        $setting = SystemSetting::where('key', 'pos_held_bills')->first();
        $bills = is_array($setting?->value['bills'] ?? null) ? $setting->value['bills'] : [];
        $remaining = array_values(array_filter($bills, fn ($b) => ($b['id'] ?? '') !== $id));
        if ($setting) {
            $setting->update(['value' => ['bills' => $remaining]]);
        }

        return redirect()->route('admin.showroom.terminal')->with('success', 'Held bill resumed to POS counter.');
    }

    public function posExchanges()
    {
        return view('admin.showroom.exchanges', [
            'exchanges' => SystemSetting::where('key', 'pos_exchanges')->value('value')['items'] ?? [],
            'sales' => ShowroomSale::latest()->take(50)->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function storePosExchange(Request $request)
    {
        $data = $request->validate([
            'invoice_no' => ['required', 'string', 'max:60'],
            'reason' => ['required', 'string', 'max:300'],
            'difference_amount' => ['nullable', 'numeric'],
        ]);

        $setting = SystemSetting::firstOrNew(['key' => 'pos_exchanges']);
        $setting->section = 'showroom';
        $items = is_array($setting->value['items'] ?? null) ? $setting->value['items'] : [];
        array_unshift($items, [
            'id' => (string) Str::uuid(),
            'invoice_no' => $data['invoice_no'],
            'reason' => $data['reason'],
            'difference_amount' => (float) ($data['difference_amount'] ?? 0),
            'processed_by' => $request->user()?->name ?? 'Cashier',
            'created_at' => now()->toIso8601String(),
        ]);
        $setting->value = ['items' => array_slice($items, 0, 200)];
        $setting->updated_by = $request->user()?->name ?? 'Cashier';
        $setting->save();

        return back()->with('success', 'POS exchange recorded.');
    }

    public function cashierSessions()
    {
        return view('admin.showroom.cashier-sessions', [
            'sessions' => SystemSetting::where('key', 'pos_cashier_sessions')->value('value')['sessions'] ?? [],
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function openCashierSession(Request $request)
    {
        $data = $request->validate([
            'store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'opening_cash' => ['required', 'numeric', 'min:0'],
        ]);

        $setting = SystemSetting::firstOrNew(['key' => 'pos_cashier_sessions']);
        $setting->section = 'showroom';
        $sessions = is_array($setting->value['sessions'] ?? null) ? $setting->value['sessions'] : [];
        array_unshift($sessions, [
            'id' => (string) Str::uuid(),
            'store_id' => $data['store_id'] ?? null,
            'cashier' => $request->user()?->name ?? 'Cashier',
            'opening_cash' => (float) $data['opening_cash'],
            'closing_cash' => null,
            'status' => 'Open',
            'opened_at' => now()->toIso8601String(),
        ]);
        $setting->value = ['sessions' => array_slice($sessions, 0, 100)];
        $setting->save();

        return back()->with('success', 'Cashier drawer session opened.');
    }

    public function closeCashierSession(Request $request)
    {
        $data = $request->validate([
            'session_id' => ['required', 'string'],
            'closing_cash' => ['required', 'numeric', 'min:0'],
        ]);

        $setting = SystemSetting::where('key', 'pos_cashier_sessions')->first();
        if ($setting) {
            $sessions = $setting->value['sessions'] ?? [];
            foreach ($sessions as &$s) {
                if (($s['id'] ?? '') === $data['session_id']) {
                    $s['closing_cash'] = (float) $data['closing_cash'];
                    $s['status'] = 'Closed';
                    $s['closed_at'] = now()->toIso8601String();
                }
            }
            $setting->update(['value' => ['sessions' => $sessions]]);
        }

        return back()->with('success', 'Cashier drawer session closed.');
    }

    public function approveDeposit(Request $request)
    {
        $data = $request->validate([
            'session_id' => ['required', 'string'],
        ]);

        $setting = SystemSetting::where('key', 'pos_cashier_sessions')->first();
        if ($setting) {
            $sessions = $setting->value['sessions'] ?? [];
            foreach ($sessions as &$s) {
                if (($s['id'] ?? '') === $data['session_id']) {
                    $s['deposit_approved'] = true;
                    $s['approved_by'] = $request->user()?->name ?? 'Admin';
                    $s['approved_at'] = now()->toIso8601String();
                }
            }
            $setting->update(['value' => ['sessions' => $sessions]]);
        }

        return back()->with('success', 'Cashier deposit handover approved.');
    }

    public function showroomInventory()
    {
        return view('admin.showroom.inventory', [
            'products' => Product::orderBy('stock_qty')->paginate(30),
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function stockRequests()
    {
        return view('admin.showroom.stock-requests', [
            'transfers' => StoreTransfer::with(['fromStore', 'toStore'])->latest()->paginate(25),
            'stores' => Store::orderBy('name')->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function storeStockRequest(Request $request)
    {
        $data = $request->validate([
            'from_store_id' => ['required', 'integer', 'exists:stores,id'],
            'to_store_id' => ['required', 'integer', 'exists:stores,id', 'different:from_store_id'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        StoreTransfer::create([
            'transfer_no' => 'REQ-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
            'from_store_id' => $data['from_store_id'],
            'to_store_id' => $data['to_store_id'],
            'items' => [],
            'status' => 'Requested',
            'created_by' => $request->user()?->name ?? 'Cashier',
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Showroom stock request submitted.');
    }

    public function branches()
    {
        return view('admin.showroom.branches', [
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function storeSale(Request $request)
    {
        $data = $request->validate([
            'store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'payment_method' => ['required', 'string', 'in:Cash,bKash,Nagad,Card'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        try {
            $sale = DB::transaction(function () use ($data, $request): ShowroomSale {
                $subtotal = 0.0;
                $lines = [];
                foreach ($data['items'] as $row) {
                    $product = Product::lockForUpdate()->findOrFail((int) $row['product_id']);
                    $qty = (int) $row['quantity'];
                    if ($product->stock_qty < $qty) {
                        throw new RuntimeException("Insufficient stock for {$product->name}.");
                    }
                    $price = (float) ($product->discount_price ?: $product->selling_price);
                    $subtotal += $price * $qty;
                    $product->decrement('stock_qty', $qty);
                    $lines[] = [
                        'product_id' => $product->id,
                        'name' => $product->name,
                        'qty' => $qty,
                        'unit_price' => $price,
                    ];
                }

                $discount = (float) ($data['discount'] ?? 0);
                $total = max(0, $subtotal - $discount);

                return ShowroomSale::create([
                    'invoice_no' => 'POS-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
                    'store_id' => $data['store_id'] ?? null,
                    'customer_name' => $data['customer_name'] ?? 'Walk-in Customer',
                    'customer_phone' => $data['customer_phone'] ?? null,
                    'items' => $lines,
                    'subtotal' => $subtotal,
                    'discount' => $discount,
                    'total_amount' => $total,
                    'paid_amount' => $total,
                    'payment_method' => $data['payment_method'],
                    'cashier_name' => $request->user()?->name ?? 'Cashier',
                    'sold_at' => now(),
                ]);
            });
        } catch (RuntimeException $e) {
            return back()->withErrors(['pos' => $e->getMessage()]);
        }

        $this->audit->record('showroom', 'Showroom POS Sale Completed', ShowroomSale::class, $sale->id, ['invoice_no' => $sale->invoice_no], $request);

        return back()->with('success', "Showroom invoice {$sale->invoice_no} recorded.");
    }

    public function storeBranch(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:stores,code'],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:300'],
        ]);

        Store::create($data);

        return back()->with('success', 'Store branch added.');
    }
}
