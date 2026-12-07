<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\CourierDispatchRequest;
use App\Models\CodSettlement;
use App\Models\Courier;
use App\Models\CourierApiLog;
use App\Models\CourierClaim;
use App\Models\CourierFraudCheck;
use App\Models\CourierPickupRequest;
use App\Models\CourierReturn;
use App\Models\CourierZone;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\Store;
use App\Services\AuditLogService;
use App\Services\CourierGatewayService;
use App\Services\IntegrationGatewayService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class AdminCourierController extends Controller
{
    public function __construct(
        private readonly CourierGatewayService $gateway,
        private readonly IntegrationGatewayService $integrations,
        private readonly AuditLogService $audit
    ) {
    }

    private function buildCourierStats(): array
    {
        $stats = [];
        foreach (CourierGatewayService::SUPPORTED_COURIERS as $code => $name) {
            $total = Shipment::where('courier_code', $code)->count();
            $delivered = Shipment::where('courier_code', $code)->whereIn('courier_status', ['Delivered', 'delivered'])->count();
            $stats[$code] = [
                'code' => $code,
                'name' => $name,
                'total' => $total,
                'delivered' => $delivered,
                'success_rate' => $total > 0 ? round(($delivered / $total) * 100, 1) : 0.0,
            ];
        }

        return $stats;
    }

    public function index()
    {
        return view('admin.couriers.index', [
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'couriers' => Courier::all()->keyBy('code'),
            'courierStats' => $this->buildCourierStats(),
            'shipments' => Shipment::with('order')->latest()->paginate(25),
            'settlements' => CodSettlement::latest()->take(20)->get(),
            'claims' => CourierClaim::latest()->take(20)->get(),
            'fraudChecks' => CourierFraudCheck::latest()->take(20)->get(),
            'apiLogs' => CourierApiLog::latest()->take(20)->get(),
        ]);
    }

    public function overview()
    {
        return $this->index();
    }

    public function accounts()
    {
        return view('admin.couriers.accounts', [
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'couriers' => Courier::all()->keyBy('code'),
            'courierStats' => $this->buildCourierStats(),
        ]);
    }

    public function saveAccount(Request $request)
    {
        $data = $request->validate([
            'courier_code' => ['required', 'string', 'max:40'],
            'mode' => ['nullable', 'in:Sandbox,Live'],
            'credentials' => ['nullable', 'array'],
        ]);

        $code = $data['courier_code'];
        $name = CourierGatewayService::SUPPORTED_COURIERS[$code] ?? ucfirst($code);
        $creds = array_filter($data['credentials'] ?? [], fn ($v) => $v !== null && $v !== '');
        $enabled = $request->boolean('enabled') && ! empty($creds);

        Courier::updateOrCreate(
            ['code' => $code],
            ['name' => $name, 'is_active' => $enabled]
        );

        $this->integrations->upsertProvider(
            $code,
            'courier',
            $name,
            $enabled,
            $data['mode'] ?? 'Live',
            $creds
        );

        $this->audit->record('couriers', "Saved courier account {$code}", null, null, [], $request);

        return back()->with('success', "{$name} credentials saved.");
    }

    public function toggleCourier(string $code)
    {
        $courier = Courier::firstOrCreate(
            ['code' => $code],
            ['name' => CourierGatewayService::SUPPORTED_COURIERS[$code] ?? ucfirst($code), 'is_active' => false]
        );
        $courier->update(['is_active' => ! $courier->is_active]);

        return back()->with('success', "{$courier->name} toggled.");
    }

    public function personalDelivery()
    {
        return view('admin.couriers.personal-delivery', [
            'shipments' => Shipment::with('order')->where('courier_code', 'personal')->latest()->paginate(25),
            'pendingOrders' => Order::whereIn('status', ['Confirmed', 'Processing', 'RTS'])->latest()->take(40)->get(),
        ]);
    }

    public function assignPersonalDelivery(Request $request)
    {
        $data = $request->validate([
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'rider_name' => ['required', 'string', 'max:120'],
            'rider_phone' => ['required', 'string', 'max:30'],
        ]);

        $order = Order::findOrFail((int) $data['order_id']);
        $tracking = 'PER-' . strtoupper(Str::random(7));

        Shipment::create([
            'order_id' => $order->id,
            'courier_code' => 'personal',
            'tracking_code' => $tracking,
            'consignment_id' => $tracking,
            'recipient_name' => $order->customer_name,
            'recipient_phone' => $order->customer_phone,
            'recipient_address' => $order->shipping_address,
            'cod_amount' => $order->payment_method === 'COD' ? ($order->due_amount > 0 ? $order->due_amount : $order->total_amount) : 0,
            'delivery_charge' => (float) $order->delivery_fee,
            'courier_status' => 'In Transit',
            'shipped_at' => now(),
            'raw_response' => ['rider_name' => $data['rider_name'], 'rider_phone' => $data['rider_phone']],
        ]);

        $order->update([
            'courier_name' => 'ALVINA Rider (' . $data['rider_name'] . ')',
            'tracking_code' => $tracking,
            'status' => 'Shipped',
        ]);

        return back()->with('success', "Assigned personal rider {$data['rider_name']} ({$tracking}).");
    }

    public function shipments()
    {
        return view('admin.couriers.shipments', [
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'shipments' => Shipment::with('order')->latest()->paginate(30),
            'dispatchableOrders' => Order::whereIn('status', ['Confirmed', 'Processing', 'RTS'])->latest()->take(50)->get(),
        ]);
    }

    public function dispatch(CourierDispatchRequest $request)
    {
        $data = $request->validated();
        $order = Order::findOrFail((int) $data['order_id']);

        try {
            $shipment = $this->gateway->dispatchShipment($order, $data['courier_code'], $data);
            $this->audit->record('couriers', 'Shipment Dispatched', Shipment::class, $shipment->id, ['tracking_code' => $shipment->tracking_code], $request);

            return back()->with('success', "Parcel booked with tracking {$shipment->tracking_code}.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['courier' => $e->getMessage()]);
        }
    }

    public function bulkDispatch(Request $request)
    {
        $data = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
            'courier_code' => ['required', 'string'],
        ]);

        $count = 0;
        foreach (Order::whereIn('id', $data['order_ids'])->get() as $order) {
            $this->gateway->dispatchShipment($order, $data['courier_code']);
            $count++;
        }

        return back()->with('success', "Dispatched {$count} shipment(s).");
    }

    public function refreshStatus(Request $request)
    {
        $shipmentIds = $request->input('shipment_ids', []);
        $shipments = empty($shipmentIds)
            ? Shipment::whereNotIn('courier_status', ['Delivered', 'Cancelled', 'Returned'])->latest()->take(25)->get()
            : Shipment::whereIn('id', $shipmentIds)->get();

        $updated = 0;
        foreach ($shipments as $shipment) {
            if ($this->gateway->refreshShipmentStatus($shipment)) {
                $updated++;
            }
        }

        return back()->with('success', "Refreshed live status for {$updated} shipment(s).");
    }

    public function pickups()
    {
        return view('admin.couriers.pickups', [
            'pickups' => CourierPickupRequest::with('store')->latest()->paginate(25),
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function requestPickup(Request $request)
    {
        $data = $request->validate([
            'courier_code' => ['required', 'string', 'max:40'],
            'store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'parcel_count' => ['required', 'integer', 'min:1'],
            'pickup_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        CourierPickupRequest::create(array_merge($data, [
            'request_code' => 'PKP-' . strtoupper(Str::random(7)),
            'status' => 'Requested',
        ]));

        return back()->with('success', 'Courier pickup requested.');
    }

    public function manifests()
    {
        return view('admin.couriers.manifests', [
            'shipments' => Shipment::with('order')->latest()->take(60)->get(),
        ]);
    }

    public function tracking()
    {
        return view('admin.couriers.tracking', [
            'shipments' => Shipment::with('order')->latest()->paginate(30),
        ]);
    }

    public function courierReturns()
    {
        return view('admin.couriers.returns', [
            'returns' => CourierReturn::with(['order', 'shipment'])->latest()->paginate(25),
        ]);
    }

    public function failedDeliveries()
    {
        return view('admin.couriers.failed', [
            'shipments' => Shipment::with('order')->whereIn('courier_status', ['Failed', 'Hold', 'Cancelled'])->latest()->paginate(25),
        ]);
    }

    public function settlements()
    {
        return view('admin.couriers.settlements', [
            'settlements' => CodSettlement::latest()->paginate(25),
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
        ]);
    }

    public function claims()
    {
        return view('admin.couriers.claims', [
            'claims' => CourierClaim::with('order')->latest()->paginate(25),
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
            'orders' => Order::latest()->take(50)->get(),
        ]);
    }

    public function updateClaim(Request $request, CourierClaim $claim)
    {
        $data = $request->validate([
            'status' => ['required', 'in:Open,In Review,Approved,Rejected,Settled'],
        ]);

        $claim->update(['status' => $data['status']]);

        return back()->with('success', "Claim {$claim->claim_no} updated to {$data['status']}.");
    }

    public function zones()
    {
        return view('admin.couriers.zones', [
            'zones' => CourierZone::orderBy('zone_type')->orderBy('district')->paginate(30),
            'supportedCouriers' => CourierGatewayService::SUPPORTED_COURIERS,
        ]);
    }

    public function saveZones(Request $request)
    {
        $data = $request->validate([
            'courier_code' => ['required', 'string', 'max:40'],
            'zone_type' => ['required', 'in:Inside Dhaka,Sub-Dhaka,Outside Dhaka'],
            'district' => ['required', 'string', 'max:80'],
            'thana_area' => ['nullable', 'string', 'max:100'],
            'base_fee' => ['required', 'numeric', 'min:0'],
            'cod_pct' => ['nullable', 'numeric', 'min:0', 'max:10'],
        ]);

        CourierZone::create(array_merge($data, ['is_active' => true]));

        return back()->with('success', 'Courier zone & rate saved.');
    }

    public function fraudCheckPage()
    {
        return view('admin.couriers.fraud-check', [
            'fraudChecks' => CourierFraudCheck::latest()->paginate(30),
        ]);
    }

    public function apiLogs()
    {
        return view('admin.couriers.logs', [
            'apiLogs' => CourierApiLog::latest()->paginate(40),
        ]);
    }

    public function fraudCheck(Request $request)
    {
        $data = $request->validate(['phone' => ['required', 'string', 'max:30']]);

        try {
            $check = $this->gateway->checkCustomerFraud($data['phone']);
            $msg = $check->status === 'High Risk'
                ? "High Risk customer ({$check->success_ratio_pct}% delivery success)."
                : "Verified customer ({$check->success_ratio_pct}% delivery success).";

            return back()->with('success', $msg);
        } catch (RuntimeException $e) {
            return back()->withErrors(['fraud' => $e->getMessage()]);
        }
    }

    public function storeSettlement(Request $request)
    {
        $data = $request->validate([
            'courier_code' => ['required', 'string', 'max:40'],
            'total_cod_collected' => ['required', 'numeric', 'min:0'],
            'courier_charges' => ['required', 'numeric', 'min:0'],
            'received_amount' => ['required', 'numeric', 'min:0'],
            'reference_no' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        CodSettlement::create([
            'settlement_no' => 'SET-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
            'courier_code' => $data['courier_code'],
            'total_cod_collected' => $data['total_cod_collected'],
            'courier_charges' => $data['courier_charges'],
            'net_payable' => max(0, (float) $data['total_cod_collected'] - (float) $data['courier_charges']),
            'received_amount' => $data['received_amount'],
            'status' => 'Reconciled',
            'reference_no' => $data['reference_no'] ?? null,
            'settled_at' => now(),
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'COD settlement recorded.');
    }

    public function storeClaim(Request $request)
    {
        $data = $request->validate([
            'courier_code' => ['required', 'string', 'max:40'],
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'claim_type' => ['required', 'string', 'in:Damaged,Lost,COD Short,Late Return'],
            'claimed_amount' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        CourierClaim::create([
            'claim_no' => 'CLM-' . strtoupper(Str::random(7)),
            'courier_code' => $data['courier_code'],
            'order_id' => $data['order_id'] ?? null,
            'claim_type' => $data['claim_type'],
            'claimed_amount' => $data['claimed_amount'],
            'status' => 'Open',
            'notes' => $data['notes'] ?? null,
        ]);

        return back()->with('success', 'Courier claim opened.');
    }
}
