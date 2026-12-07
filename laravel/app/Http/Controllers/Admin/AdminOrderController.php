<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExchangeRequest;
use App\Http\Requests\StoreOrderRequest;
use App\Models\AbandonedCart;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\CourierGatewayService;
use App\Services\OrderWorkflowService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminOrderController extends Controller
{
    public const WORKFLOW_STATUSES = [
        'Pending',
        'Confirmed',
        'Processing',
        'RTS',
        'Shipped',
        'Delivered',
        'On Hold',
        'Cancelled',
        'Failed',
        'Returned',
        'Pending Return',
        'Partial',
        'Exchange Requested',
        'Exchanged',
        'Preorder',
        'Pending Cancel',
        'Lost',
    ];

    public function __construct(
        private readonly OrderWorkflowService $orders,
        private readonly CourierGatewayService $couriers,
        private readonly AuditLogService $audit
    ) {
    }

    public function index(Request $request)
    {
        $query = Order::with(['items', 'shipments'])->latest();

        if ($request->filled('division') && $request->input('division') !== 'All') {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->filled('status') && $request->input('status') !== 'All') {
            $query->where('status', (string) $request->input('status'));
        }
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where(fn ($sub) => $sub
                ->where('order_number', 'like', "%{$s}%")
                ->orWhere('customer_name', 'like', "%{$s}%")
                ->orWhere('customer_phone', 'like', "%{$s}%"));
        }

        return view('admin.orders.index', [
            'orders' => $query->paginate(25)->withQueryString(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
            'couriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'statuses' => self::WORKFLOW_STATUSES,
        ]);
    }

    public function create()
    {
        return view('admin.orders.create', [
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
            'deliveryZones' => OrderWorkflowService::DELIVERY_ZONES,
            'template' => SystemSetting::where('key', 'manual_order_template')->value('value') ?? [],
        ]);
    }

    public function show(Order $order)
    {
        return view('admin.orders.show', [
            'order' => $order->load(['items.product', 'customer', 'shipments', 'exchanges', 'statusHistory']),
            'couriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'statuses' => self::WORKFLOW_STATUSES,
        ]);
    }

    public function edit(Order $order)
    {
        return view('admin.orders.edit', [
            'order' => $order->load(['items.product']),
            'deliveryZones' => OrderWorkflowService::DELIVERY_ZONES,
            'statuses' => self::WORKFLOW_STATUSES,
        ]);
    }

    public function update(Request $request, Order $order)
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:140'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'shipping_address' => ['required', 'string', 'max:500'],
            'delivery_zone' => ['required', 'string', 'max:60'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $order->update($data);
        $this->audit->record('orders', 'Order Updated', Order::class, $order->id, [], $request);

        return redirect()->route('admin.orders.show', $order)->with('success', "Order {$order->order_number} updated.");
    }

    public function invoice(Order $order)
    {
        return view('admin.orders.invoice', [
            'order' => $order->load(['items', 'customer']),
        ]);
    }

    public function label(Order $order)
    {
        return view('admin.orders.label', [
            'order' => $order->load(['items', 'shipments']),
        ]);
    }

    public function store(StoreOrderRequest $request)
    {
        $payload = $request->validated();
        $payload['source'] = (string) ($payload['source'] ?? 'Manual');
        $payload['channel_type'] = (string) ($payload['channel_type'] ?? 'Manual');

        try {
            $order = $this->orders->createOrder($payload);
            $this->audit->record('orders', 'Manual Order Created', Order::class, $order->id, ['order_number' => $order->order_number], $request);

            return back()->with('success', "Order {$order->order_number} created.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['order' => $e->getMessage()])->withInput();
        }
    }

    public function updateStatus(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => ['required', 'string', Rule::in(self::WORKFLOW_STATUSES)],
            'note' => ['nullable', 'string', 'max:300'],
        ]);

        $this->orders->transitionStatus($order, $data['status'], $request->user()?->name ?? 'Admin', $data['note'] ?? null);
        $this->audit->record('orders', 'Order Status Updated', Order::class, $order->id, ['status' => $data['status']], $request);

        return back()->with('success', "Order {$order->order_number} updated to {$data['status']}.");
    }

    public function addNote(Request $request, Order $order)
    {
        $data = $request->validate(['note' => ['required', 'string', 'max:500']]);
        $nextNotes = trim(($order->notes ? $order->notes . "\n" : '') . '[' . now()->format('Y-m-d H:i') . ' ' . ($request->user()?->name ?? 'Admin') . '] ' . $data['note']);
        $order->update(['notes' => $nextNotes]);

        return back()->with('success', 'Internal note added to order.');
    }

    public function verifyPayment(Request $request, Order $order)
    {
        $order->update([
            'verified_payment' => true,
            'payment_status' => (float) $order->advance_paid >= (float) $order->total_amount ? 'Paid' : 'Partial',
        ]);
        $this->audit->record('orders', 'Order Payment Verified', Order::class, $order->id, [], $request);

        return back()->with('success', "Payment verified for {$order->order_number}.");
    }

    public function destroy(Request $request, Order $order)
    {
        $order->delete();
        $this->audit->record('orders', 'Order Moved to Trash', Order::class, $order->id, ['order_number' => $order->order_number], $request);

        return back()->with('success', "Order {$order->order_number} moved to trash.");
    }

    public function trash()
    {
        return view('admin.orders.trash', [
            'orders' => Order::onlyTrashed()->latest('deleted_at')->paginate(25),
        ]);
    }

    public function restore(Request $request, int $id)
    {
        $order = Order::onlyTrashed()->findOrFail($id);
        $order->restore();
        $this->audit->record('orders', 'Order Restored from Trash', Order::class, $order->id, [], $request);

        return back()->with('success', "Order {$order->order_number} restored.");
    }

    public function purge(Request $request, int $id)
    {
        $order = Order::onlyTrashed()->findOrFail($id);
        $number = $order->order_number;
        $order->forceDelete();
        $this->audit->record('orders', 'Order Permanently Purged', Order::class, $id, ['order_number' => $number], $request);

        return back()->with('success', "Order {$number} permanently deleted.");
    }

    public function preorders()
    {
        return view('admin.orders.preorders', [
            'orders' => Order::with('items')->where('status', 'Preorder')->latest()->paginate(25),
        ]);
    }

    public function sources()
    {
        return view('admin.orders.sources', [
            'breakdown' => Order::selectRaw('source, count(*) as total, coalesce(sum(total_amount),0) as revenue')
                ->groupBy('source')
                ->get(),
        ]);
    }

    public function auditHistory()
    {
        return view('admin.orders.audit-history', [
            'history' => OrderStatusHistory::with('order')->latest()->paginate(35),
        ]);
    }

    public function manualTemplate()
    {
        return view('admin.orders.manual-template', [
            'template' => SystemSetting::where('key', 'manual_order_template')->value('value') ?? [],
        ]);
    }

    public function saveManualTemplate(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'manual_order_template']);
        $setting->section = 'orders';
        $setting->value = $request->except(['_token']);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Manual order template saved.');
    }

    public function export(Request $request): StreamedResponse
    {
        $orders = Order::latest()->take(1000)->get();

        return response()->streamDownload(function () use ($orders): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Order No', 'Customer', 'Phone', 'Division', 'Source', 'Total', 'Paid', 'Due', 'Status']);
            foreach ($orders as $o) {
                fputcsv($out, [$o->order_number, $o->customer_name, $o->customer_phone, $o->division, $o->source, $o->total_amount, $o->advance_paid, $o->due_amount, $o->status]);
            }
            fclose($out);
        }, 'alvina-orders.csv', ['Content-Type' => 'text/csv']);
    }

    public function bulkStatus(Request $request)
    {
        $data = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
            'status' => ['required', 'string', Rule::in(self::WORKFLOW_STATUSES)],
        ]);

        foreach (Order::whereIn('id', $data['order_ids'])->get() as $order) {
            $this->orders->transitionStatus($order, $data['status'], $request->user()?->name ?? 'Admin');
        }

        return back()->with('success', 'Selected orders updated to ' . $data['status'] . '.');
    }

    public function bulkCourier(Request $request)
    {
        $data = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
            'courier_code' => ['required', 'string'],
        ]);

        $count = 0;
        foreach (Order::whereIn('id', $data['order_ids'])->get() as $order) {
            $this->couriers->dispatchShipment($order, $data['courier_code']);
            $count++;
        }

        return back()->with('success', "Dispatched {$count} parcel(s).");
    }

    public function bulkDelete(Request $request)
    {
        $data = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
        ]);

        Order::whereIn('id', $data['order_ids'])->delete();

        return back()->with('success', 'Selected orders moved to trash.');
    }

    public function exchanges()
    {
        return view('admin.orders.exchanges', [
            'exchanges' => OrderExchange::with(['originalOrder', 'customer'])->latest()->paginate(25),
            'orders' => Order::latest()->take(50)->get(),
        ]);
    }

    public function storeExchange(StoreExchangeRequest $request)
    {
        $data = $request->validated();
        $order = Order::findOrFail((int) $data['order_id']);
        $exchange = $this->orders->initiateExchange($order, $data);

        $this->audit->record('orders', 'Replacement Exchange Created', OrderExchange::class, $exchange->id, ['exchange_code' => $exchange->exchange_code], $request);

        return back()->with('success', "Replacement exchange {$exchange->exchange_code} created.");
    }

    public function abandonedCarts()
    {
        return view('admin.orders.abandoned-carts', [
            'carts' => AbandonedCart::latest()->paginate(25),
        ]);
    }
}
