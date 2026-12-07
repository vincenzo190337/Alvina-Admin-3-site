<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExchangeRequest;
use App\Models\CourierReturn;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\OrderWorkflowService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminExchangeReturnController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $orders,
        private readonly AuditLogService $audit
    ) {
    }

    public function index()
    {
        return view('admin.exchanges.index', [
            'exchanges' => OrderExchange::with(['originalOrder', 'customer'])->latest()->paginate(25),
            'orders' => Order::latest()->take(50)->get(),
        ]);
    }

    public function create()
    {
        return view('admin.exchanges.create', [
            'orders' => Order::with('items')->latest()->take(50)->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function store(StoreExchangeRequest $request)
    {
        $data = $request->validated();
        $order = Order::findOrFail((int) $data['order_id']);
        $exchange = $this->orders->initiateExchange($order, $data);

        $this->audit->record('exchanges', 'Two-Way Exchange Created', OrderExchange::class, $exchange->id, ['exchange_code' => $exchange->exchange_code], $request);

        return redirect()->route('admin.exchanges.show', $exchange)->with('success', "Exchange {$exchange->exchange_code} created.");
    }

    public function show(OrderExchange $exchange)
    {
        return view('admin.exchanges.show', [
            'exchange' => $exchange->load(['originalOrder.items', 'customer']),
        ]);
    }

    public function updateStatus(Request $request, OrderExchange $exchange)
    {
        $data = $request->validate([
            'status' => ['required', 'in:Requested,Approved,In Transit,Received,Inspected,Completed,Rejected'],
        ]);

        $exchange->update(['status' => $data['status']]);
        if ($exchange->originalOrder) {
            $exchange->originalOrder->update(['exchange_status' => $data['status']]);
        }

        return back()->with('success', "Exchange {$exchange->exchange_code} updated to {$data['status']}.");
    }

    public function receiveAccept(Request $request, OrderExchange $exchange)
    {
        $exchange->update([
            'status' => 'Received',
            'received_at' => now(),
            'received_by' => $request->user()?->name ?? 'Admin',
        ]);

        return back()->with('success', 'Returned parcel marked as received & accepted.');
    }

    public function inspect(Request $request, OrderExchange $exchange)
    {
        $data = $request->validate([
            'condition' => ['required', 'in:Good,Damaged,Wrong Item'],
            'restock' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:400'],
        ]);

        DB::transaction(function () use ($data, $exchange, $request): void {
            $exchange->update([
                'status' => 'Inspected',
                'inspection_condition' => $data['condition'],
                'notes' => $data['notes'] ?? $exchange->notes,
            ]);

            if ($request->boolean('restock') && $data['condition'] === 'Good' && is_array($exchange->returned_items)) {
                foreach ($exchange->returned_items as $item) {
                    if (! empty($item['product_id'])) {
                        $product = Product::lockForUpdate()->find((int) $item['product_id']);
                        $qty = max(1, (int) ($item['quantity'] ?? 1));
                        if ($product) {
                            $product->increment('stock_qty', $qty);
                            StockMovement::create([
                                'product_id' => $product->id,
                                'type' => 'Exchange Restock',
                                'quantity_delta' => $qty,
                                'balance_after' => (int) $product->fresh()->stock_qty,
                                'reference_type' => OrderExchange::class,
                                'reference_id' => $exchange->id,
                                'actor_name' => $request->user()?->name ?? 'Admin',
                                'notes' => "Inspected return from {$exchange->exchange_code}",
                            ]);
                        }
                    }
                }
            }
        });

        return back()->with('success', 'Returned product inspection saved.');
    }

    public function dispatchReplacement(OrderExchange $exchange)
    {
        $exchange->update(['status' => 'Completed', 'completed_at' => now()]);
        if ($exchange->originalOrder) {
            $exchange->originalOrder->update(['exchange_status' => 'Exchanged']);
        }

        return back()->with('success', 'Replacement parcel marked dispatched & exchange completed.');
    }

    public function policy()
    {
        return view('admin.exchanges.policy', [
            'policy' => SystemSetting::where('key', 'exchange_policy_settings')->value('value') ?? [
                'exchange_window_days' => '',
                'allow_size_exchange' => true,
                'require_unboxing_video' => false,
                'policy_note' => '',
            ],
        ]);
    }

    public function savePolicy(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'exchange_policy_settings']);
        $setting->section = 'exchanges';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Exchange policy configuration saved.');
    }

    public function returnsIndex()
    {
        return view('admin.exchanges.returns', [
            'returnOrders' => Order::whereIn('status', ['Returned', 'Pending Return'])->latest()->paginate(25),
            'courierReturns' => CourierReturn::with(['order', 'shipment'])->latest()->take(30)->get(),
        ]);
    }

    public function storeReturn(Request $request)
    {
        $data = $request->validate([
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'reason' => ['required', 'string', 'max:300'],
        ]);

        $order = Order::findOrFail((int) $data['order_id']);
        $this->orders->transitionStatus($order, 'Pending Return');
        $order->update(['notes' => trim(($order->notes ? $order->notes . "\n" : '') . 'Return reason: ' . $data['reason'])]);

        return back()->with('success', "Return queued for {$order->order_number}.");
    }

    public function approveReturn(Order $order)
    {
        $this->orders->transitionStatus($order, 'Returned');

        return back()->with('success', "Order {$order->order_number} marked Returned.");
    }

    public function restockReturn(Request $request, Order $order)
    {
        DB::transaction(function () use ($order, $request): void {
            foreach ($order->items as $item) {
                if ($item->product_id) {
                    $product = Product::lockForUpdate()->find($item->product_id);
                    if ($product) {
                        $product->increment('stock_qty', $item->quantity);
                        StockMovement::create([
                            'product_id' => $product->id,
                            'type' => 'Return Restock',
                            'quantity_delta' => $item->quantity,
                            'balance_after' => (int) $product->fresh()->stock_qty,
                            'reference_type' => Order::class,
                            'reference_id' => $order->id,
                            'actor_name' => $request->user()?->name ?? 'Admin',
                            'notes' => "Restocked from returned order {$order->order_number}",
                        ]);
                    }
                }
            }
            $order->update(['status' => 'Returned']);
        });

        return back()->with('success', "Returned items restocked for {$order->order_number}.");
    }

    public function inventoryHistory()
    {
        return view('admin.exchanges.inventory-history', [
            'movements' => StockMovement::with('product')
                ->whereIn('type', ['Exchange Restock', 'Return Restock'])
                ->latest()
                ->paginate(30),
        ]);
    }

    public function exportReturns(): StreamedResponse
    {
        $orders = Order::whereIn('status', ['Returned', 'Pending Return'])->latest()->get();

        return response()->streamDownload(function () use ($orders): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Order No', 'Customer', 'Phone', 'Division', 'Total', 'Status']);
            foreach ($orders as $o) {
                fputcsv($out, [$o->order_number, $o->customer_name, $o->customer_phone, $o->division, $o->total_amount, $o->status]);
            }
            fclose($out);
        }, 'alvina-returns.csv', ['Content-Type' => 'text/csv']);
    }
}
