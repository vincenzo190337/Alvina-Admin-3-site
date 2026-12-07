<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CodSettlement;
use App\Models\Courier;
use App\Models\CourierApiLog;
use App\Models\CourierClaim;
use App\Models\CourierDeliveryException;
use App\Models\CourierFraudCheck;
use App\Models\CourierManifest;
use App\Models\CourierPickupRequest;
use App\Models\CourierReturn;
use App\Models\CourierZone;
use App\Models\IntegrationProvider;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\CourierGatewayService;
use App\Services\CourierSerializer;
use App\Services\EncryptionService;
use App\Services\OrderWorkflowSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class CourierApiController extends Controller
{
    public function __construct(
        private readonly CourierGatewayService $gateway,
        private readonly EncryptionService $encryption,
        private readonly AuditLogService $audit
    ) {
    }

    private function parseNumericId(string|int $rawId, string $prefix = ''): int
    {
        if (is_int($rawId) || ctype_digit((string) $rawId)) {
            return (int) $rawId;
        }
        $str = (string) $rawId;
        if ($prefix !== '' && str_starts_with($str, $prefix)) {
            $str = substr($str, strlen($prefix));
        }

        return (int) preg_replace('/[^0-9]/', '', explode('-', $str)[0]);
    }

    private function serializeAllCouriers(): array
    {
        $providers = IntegrationProvider::where('category', 'courier')->get()->keyBy('provider_key');

        return Courier::orderByDesc('is_default')->orderBy('id')->get()->map(function (Courier $c) use ($providers): array {
            $provider = $providers->get($c->code);
            $creds = $this->gateway->getCourierCredentials($c->code);

            return CourierSerializer::courierToFrontend($c, $provider, $creds);
        })->values()->all();
    }

    public function state(): JsonResponse
    {
        $deliveryMenSetting = SystemSetting::where('key', 'personal_delivery_men')->value('value');

        return response()->json([
            'ok' => true,
            'couriers' => $this->serializeAllCouriers(),
            'shipments' => Shipment::with('order')->latest()->take(400)->get()->map(fn (Shipment $s) => CourierSerializer::shipmentToFrontend($s))->values(),
            'courierPickups' => CourierPickupRequest::latest()->take(200)->get()->map(fn (CourierPickupRequest $p) => CourierSerializer::pickupToFrontend($p))->values(),
            'courierManifests' => CourierManifest::latest()->take(150)->get()->map(fn (CourierManifest $m) => CourierSerializer::manifestToFrontend($m))->values(),
            'courierReturns' => CourierReturn::latest()->take(200)->get()->map(fn (CourierReturn $r) => CourierSerializer::courierReturnToFrontend($r))->values(),
            'failedDeliveries' => CourierDeliveryException::where('case_kind', 'failed_delivery')->latest()->take(200)->get()->map(fn (CourierDeliveryException $e) => CourierSerializer::failedDeliveryToFrontend($e))->values(),
            'courierExceptions' => CourierDeliveryException::where('case_kind', 'exception')->latest()->take(200)->get()->map(fn (CourierDeliveryException $e) => CourierSerializer::exceptionToFrontend($e))->values(),
            'courierZones' => CourierZone::orderBy('zone_type')->orderBy('district')->get(),
            'courierClaims' => CourierClaim::latest()->take(100)->get(),
            'courierApiLogs' => CourierApiLog::latest()->take(300)->get()->map(fn (CourierApiLog $l) => CourierSerializer::apiLogToFrontend($l, $this->encryption))->values(),
            'fraudChecks' => CourierFraudCheck::latest()->take(100)->get()->map(fn (CourierFraudCheck $f) => CourierSerializer::fraudCheckToFrontend($f))->values(),
            'codSettlements' => CodSettlement::latest()->take(200)->get()->map(fn (CodSettlement $st) => CourierSerializer::settlementToFrontend($st))->values(),
            'deliveryMen' => is_array($deliveryMenSetting['riders'] ?? null) ? $deliveryMenSetting['riders'] : [],
        ]);
    }

    public function saveCourier(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable', 'integer'],
            'name' => ['required', 'string', 'max:120'],
            'providerId' => ['nullable', 'string', 'max:60'],
            'code' => ['nullable', 'string', 'max:40'],
            'courierType' => ['nullable', 'string', 'max:60'],
            'contact' => ['nullable', 'string', 'max:80'],
            'serviceCoverage' => ['nullable', 'string', 'max:160'],
            'codAvailable' => ['nullable', 'boolean'],
            'isDefault' => ['nullable', 'boolean'],
            'defaultInsideCharge' => ['nullable', 'numeric', 'min:0'],
            'defaultOutsideCharge' => ['nullable', 'numeric', 'min:0'],
            'returnCharge' => ['nullable', 'numeric', 'min:0'],
            'pickupAddress' => ['nullable', 'string', 'max:400'],
            'pickupContact' => ['nullable', 'string', 'max:120'],
            'pickupPhone' => ['nullable', 'string', 'max:40'],
            'serviceAreas' => ['nullable', 'array'],
            'webhookUrl' => ['nullable', 'string', 'max:255'],
            'apiKey' => ['nullable', 'string', 'max:400'],
            'token' => ['nullable', 'string', 'max:400'],
            'courierSecretKey' => ['nullable', 'string', 'max:400'],
            'clientId' => ['nullable', 'string', 'max:200'],
            'storeId' => ['nullable', 'string', 'max:120'],
            'webhookSecret' => ['nullable', 'string', 'max:255'],
            'baseUrl' => ['nullable', 'string', 'max:255'],
            'extraParams' => ['nullable', 'string', 'max:500'],
            'status' => ['nullable', 'in:Active,Inactive'],
        ]);

        try {
            $courier = $this->gateway->saveCourierConfig($data);
            $this->audit->record('couriers', "Saved courier {$courier->name}", Courier::class, $courier->id, ['code' => $courier->code], $request);

            return response()->json([
                'ok' => true,
                'courier' => CourierSerializer::courierToFrontend($courier, IntegrationProvider::where('provider_key', $courier->code)->first(), $this->gateway->getCourierCredentials($courier->code)),
                'couriers' => $this->serializeAllCouriers(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function deleteCourier(Request $request): JsonResponse
    {
        $data = $request->validate([
            'id' => ['required', 'integer'],
        ]);

        $courier = Courier::find((int) $data['id']);
        if ($courier) {
            IntegrationProvider::where('provider_key', $courier->code)->where('category', 'courier')->delete();
            $this->audit->record('couriers', "Removed courier {$courier->name}", Courier::class, $courier->id, ['code' => $courier->code], $request);
            $courier->delete();
        }

        return response()->json([
            'ok' => true,
            'couriers' => $this->serializeAllCouriers(),
        ]);
    }

    public function testConnection(Request $request): JsonResponse
    {
        $data = $request->validate([
            'courier_code' => ['required_without:providerId', 'nullable', 'string', 'max:60'],
            'providerId' => ['required_without:courier_code', 'nullable', 'string', 'max:60'],
        ]);

        $code = (string) ($data['courier_code'] ?? $data['providerId']);

        try {
            $result = $this->gateway->testCourierConnection($code);

            return response()->json([
                'ok' => (bool) ($result['ok'] ?? false),
                'message' => $result['message'] ?? 'Connection test completed.',
                'statusCode' => $result['statusCode'] ?? null,
                'couriers' => $this->serializeAllCouriers(),
                'courierApiLogs' => CourierApiLog::latest()->take(100)->get()->map(fn (CourierApiLog $l) => CourierSerializer::apiLogToFrontend($l, $this->encryption))->values(),
            ], ($result['ok'] ?? false) ? 200 : 422);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage(), 'message' => $e->getMessage()], 422);
        }
    }

    public function fraudCheck(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required_without:mobile', 'nullable', 'string', 'max:30'],
            'mobile' => ['required_without:phone', 'nullable', 'string', 'max:30'],
        ]);

        $phone = (string) ($data['phone'] ?? $data['mobile']);

        try {
            $report = $this->gateway->checkCustomerFraud($phone);
            $record = [
                'id' => 'fc-' . ($report['id'] ?? time()),
                'mobile' => $report['phone'],
                'providerName' => ($report['provider'] ?? 'internal_database') === 'bd_courier'
                    ? 'BD Courier + Alvina MySQL'
                    : 'Alvina MySQL Order Ledger',
                'totalParcels' => $report['totalParcels'],
                'deliveredCount' => $report['delivered'],
                'cancelledCount' => $report['cancelled'],
                'returnCount' => $report['cancelled'],
                'successRate' => $report['deliveryRate'],
                'riskLevel' => $report['riskLevel'],
                'courierBreakdown' => $report['courierBreakdown'],
                'recommendation' => $report['recommendation'] ?? '',
                'notes' => $report['notes'] ?? [],
                'checkedAt' => $report['checkedAt'] ?? now()->toIso8601String(),
            ];

            return response()->json([
                'ok' => true,
                'result' => $report,
                'report' => $report,
                'record' => $record,
                'internalOrderCount' => $report['internalOrderCount'] ?? $report['totalParcels'],
                'isHighRisk' => ($report['riskLevel'] ?? 'Safe') === 'High',
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function fraudChecks(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'fraudChecks' => CourierFraudCheck::latest()->take(100)->get()->map(fn (CourierFraudCheck $f) => CourierSerializer::fraudCheckToFrontend($f))->values(),
        ]);
    }

    public function dispatch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_id' => ['required_without:orderId', 'nullable', 'integer', 'exists:orders,id'],
            'orderId' => ['required_without:order_id', 'nullable', 'integer', 'exists:orders,id'],
            'courier_code' => ['required_without:providerId', 'nullable', 'string', 'max:60'],
            'providerId' => ['required_without:courier_code', 'nullable', 'string', 'max:60'],
            'courierName' => ['nullable', 'string', 'max:120'],
            'recipient_name' => ['nullable', 'string', 'max:120'],
            'recipient_phone' => ['nullable', 'string', 'max:30'],
            'recipient_address' => ['nullable', 'string', 'max:500'],
            'cod_amount' => ['nullable', 'numeric', 'min:0'],
            'codAmount' => ['nullable', 'numeric', 'min:0'],
            'deliveryCharge' => ['nullable', 'numeric', 'min:0'],
            'parcelWeightKg' => ['nullable', 'numeric', 'min:0.1'],
            'weight_grams' => ['nullable', 'integer', 'min:50'],
            'district' => ['nullable', 'string', 'max:80'],
            'area' => ['nullable', 'string', 'max:120'],
            'specialInstructions' => ['nullable', 'string', 'max:500'],
            'manual_consignment_id' => ['nullable', 'string', 'max:100'],
            'manual_tracking_code' => ['nullable', 'string', 'max:100'],
            'allowRebook' => ['nullable', 'boolean'],
        ]);

        $orderId = (int) ($data['order_id'] ?? $data['orderId']);
        $courierCode = (string) ($data['courier_code'] ?? $data['providerId']);
        $order = Order::with(['items', 'statusHistories'])->findOrFail($orderId);

        try {
            $overrides = [
                'courier_name' => $data['courierName'] ?? null,
                'recipient_name' => $data['recipient_name'] ?? null,
                'recipient_phone' => $data['recipient_phone'] ?? null,
                'recipient_address' => $data['recipient_address'] ?? null,
                'cod_amount' => $data['cod_amount'] ?? $data['codAmount'] ?? null,
                'delivery_charge' => $data['deliveryCharge'] ?? null,
                'parcel_weight_kg' => $data['parcelWeightKg'] ?? null,
                'weight_grams' => $data['weight_grams'] ?? null,
                'district' => $data['district'] ?? null,
                'area' => $data['area'] ?? null,
                'special_instructions' => $data['specialInstructions'] ?? null,
                'manual_consignment_id' => $data['manual_consignment_id'] ?? null,
                'manual_tracking_code' => $data['manual_tracking_code'] ?? null,
            ];

            $shipment = $this->gateway->dispatchShipment(
                $order,
                $courierCode,
                array_filter($overrides, fn ($v) => $v !== null),
                (bool) ($data['allowRebook'] ?? false),
                $request->user()?->name ?? 'Admin'
            );

            $this->audit->record('couriers', "Booked shipment {$shipment->consignment_id} for order #{$order->order_number}", Shipment::class, $shipment->id, ['courier' => $shipment->courier_code], $request);

            return response()->json([
                'ok' => true,
                'shipment' => CourierSerializer::shipmentToFrontend($shipment->fresh('order')),
                'order' => OrderWorkflowSerializer::orderToFrontend($order->fresh(['items', 'statusHistories', 'shipment'])),
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function bulkDispatch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'orderIds' => ['required', 'array', 'min:1'],
            'orderIds.*' => ['integer', 'exists:orders,id'],
            'providerId' => ['required', 'string', 'max:60'],
            'parcelWeightKg' => ['nullable', 'numeric', 'min:0.1'],
        ]);

        $succeeded = [];
        $failed = [];
        $actor = $request->user()?->name ?? 'Admin';
        $weightKg = (float) ($data['parcelWeightKg'] ?? 0.5);

        foreach (Order::whereIn('id', $data['orderIds'])->get() as $order) {
            try {
                $shp = $this->gateway->dispatchShipment($order, $data['providerId'], ['parcel_weight_kg' => $weightKg], false, $actor);
                $succeeded[] = CourierSerializer::shipmentToFrontend($shp->fresh('order'));
            } catch (RuntimeException $e) {
                $failed[] = [
                    'orderId' => (int) $order->id,
                    'orderNumber' => $order->order_number,
                    'reason' => $e->getMessage(),
                ];
            }
        }

        return response()->json([
            'ok' => true,
            'succeeded' => $succeeded,
            'failed' => $failed,
        ]);
    }

    public function cancelShipment(Request $request, string $shipmentId): JsonResponse
    {
        $id = $this->parseNumericId($shipmentId, 'SHP-');
        $shipment = Shipment::findOrFail($id);
        $reason = trim((string) $request->input('reason', 'Cancelled from Shipments Console'));

        try {
            $updated = $this->gateway->cancelShipment($shipment, $request->user()?->name ?? 'Admin', $reason);

            return response()->json([
                'ok' => true,
                'shipment' => CourierSerializer::shipmentToFrontend($updated->fresh('order')),
                'message' => "Shipment {$updated->consignment_id} cancelled.",
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function refreshTracking(Request $request): JsonResponse
    {
        $shipmentIdsRaw = (array) $request->input('shipmentIds', $request->input('shipment_ids', []));
        $orderIdsRaw = (array) $request->input('orderIds', []);
        if ($request->filled('orderId')) {
            $orderIdsRaw[] = (int) $request->input('orderId');
        }
        if ($request->filled('shipmentId')) {
            $shipmentIdsRaw[] = $request->input('shipmentId');
        }

        $query = Shipment::with('order');
        if (! empty($shipmentIdsRaw)) {
            $numericIds = array_filter(array_map(fn ($v) => $this->parseNumericId($v, 'SHP-'), $shipmentIdsRaw));
            $query->whereIn('id', $numericIds);
        } elseif (! empty($orderIdsRaw)) {
            $query->whereIn('order_id', array_map('intval', $orderIdsRaw))->where('courier_status', '!=', 'Cancelled');
        } else {
            $query->whereNotIn('courier_status', ['Delivered', 'Cancelled', 'Returned to Warehouse'])->latest()->take(25);
        }

        $shipments = $query->get();
        $results = [];
        $updatedCount = 0;
        $skippedCount = 0;
        $errorCount = 0;

        foreach ($shipments as $shipment) {
            $res = $this->gateway->refreshShipmentStatus($shipment);
            if (! empty($res['updated'])) {
                $updatedCount++;
                $freshShipment = $res['shipment'];
                $results[] = [
                    'orderId' => (int) $freshShipment->order_id,
                    'outcome' => 'updated',
                    'courierService' => $freshShipment->courier_name ?: $freshShipment->courier_code,
                    'courierStatus' => $freshShipment->courier_status,
                    'order' => $freshShipment->order ? OrderWorkflowSerializer::orderToFrontend($freshShipment->order->fresh(['items', 'statusHistories', 'shipment'])) : null,
                ];
            } else {
                $skippedCount++;
                $results[] = [
                    'orderId' => (int) $shipment->order_id,
                    'outcome' => 'skipped',
                    'courierService' => $shipment->courier_name ?: $shipment->courier_code,
                    'reason' => $res['reason'] ?? 'No update from carrier.',
                ];
            }
        }

        if ($shipments->isEmpty() && ! empty($orderIdsRaw)) {
            foreach ($orderIdsRaw as $oid) {
                $skippedCount++;
                $results[] = [
                    'orderId' => (int) $oid,
                    'outcome' => 'skipped',
                    'reason' => 'No active courier consignment booked for this order yet.',
                ];
            }
        }

        return response()->json([
            'ok' => true,
            'refreshed' => $updatedCount,
            'updatedCount' => $updatedCount,
            'skippedCount' => $skippedCount,
            'errorCount' => $errorCount,
            'results' => $results,
            'shipments' => $shipments->map(fn (Shipment $s) => CourierSerializer::shipmentToFrontend($s->fresh('order')))->values(),
        ]);
    }

    public function recordTrackingEvent(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shipmentId' => ['required', 'string'],
            'rawStatus' => ['required', 'string', 'max:80'],
            'location' => ['nullable', 'string', 'max:160'],
            'note' => ['nullable', 'string', 'max:500'],
            'source' => ['nullable', 'in:api,webhook,manual'],
            'eventTimestamp' => ['nullable', 'string'],
        ]);

        $id = $this->parseNumericId($data['shipmentId'], 'SHP-');
        $shipment = Shipment::with('order')->findOrFail($id);

        $res = $this->gateway->processTrackingEvent(
            $shipment,
            $data['rawStatus'],
            (string) ($data['location'] ?? 'Courier Network'),
            (string) ($data['note'] ?? 'Status updated'),
            (string) ($data['source'] ?? 'manual'),
            $data['eventTimestamp'] ?? null
        );

        return response()->json([
            'ok' => true,
            'duplicate' => (bool) ($res['duplicate'] ?? false),
            'exchangeLocked' => (bool) ($res['exchangeLocked'] ?? false),
            'message' => $res['message'],
            'shipment' => CourierSerializer::shipmentToFrontend($res['shipment']->fresh('order')),
            'order' => $shipment->order ? OrderWorkflowSerializer::orderToFrontend($shipment->order->fresh(['items', 'statusHistories', 'shipment'])) : null,
        ]);
    }

    public function savePickup(Request $request): JsonResponse
    {
        $data = $request->validate([
            'courierId' => ['required', 'string', 'max:60'],
            'pickupLocation' => ['required', 'string', 'max:160'],
            'pickupAddress' => ['required', 'string', 'max:400'],
            'pickupContact' => ['required', 'string', 'max:120'],
            'pickupPhone' => ['required', 'string', 'max:40'],
            'shipmentIds' => ['required', 'array', 'min:1'],
            'pickupDate' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:400'],
        ]);

        $code = $this->gateway->inferProviderCode($data['courierId']);
        $courierName = Courier::where('code', $code)->value('name') ?: (CourierGatewayService::SUPPORTED_COURIERS[$code] ?? ucfirst($code));
        $pickupMode = in_array($code, ['pathao', 'ecourier'], true) ? 'API' : 'Manual';
        $actor = $request->user()?->name ?? 'Admin';

        $pickup = CourierPickupRequest::create([
            'request_code' => strtoupper(substr($code, 0, 3)) . '-PK-' . strtoupper(Str::random(5)),
            'courier_code' => $code,
            'courier_name' => $courierName,
            'pickup_mode' => $pickupMode,
            'pickup_location' => $data['pickupLocation'],
            'pickup_address' => $data['pickupAddress'],
            'pickup_contact' => $data['pickupContact'],
            'pickup_phone' => $data['pickupPhone'],
            'shipment_ids' => $data['shipmentIds'],
            'parcel_count' => count($data['shipmentIds']),
            'pickup_date' => $data['pickupDate'],
            'status' => 'Requested',
            'notes' => $data['notes'] ?? null,
            'created_by' => $actor,
        ]);

        $numericIds = array_filter(array_map(fn ($v) => $this->parseNumericId($v, 'SHP-'), $data['shipmentIds']));
        if (! empty($numericIds)) {
            foreach (Shipment::whereIn('id', $numericIds)->get() as $shp) {
                $timeline = is_array($shp->timeline) ? $shp->timeline : [];
                $timeline[] = [
                    'id' => 'ev-pkp-' . Str::random(5),
                    'status' => 'Pickup Requested',
                    'timestamp' => now()->toIso8601String(),
                    'location' => $data['pickupLocation'],
                    'note' => "{$pickupMode} pickup {$pickup->request_code} created by {$actor}",
                    'source' => $pickupMode === 'API' ? 'api' : 'manual',
                ];
                $shp->update([
                    'pickup_request_id' => $pickup->id,
                    'courier_status' => $shp->courier_status === 'Booked' ? 'Pickup Requested' : $shp->courier_status,
                    'timeline' => $timeline,
                ]);
            }
        }

        return response()->json([
            'ok' => true,
            'pickup' => CourierSerializer::pickupToFrontend($pickup),
        ], 201);
    }

    public function updatePickupStatus(Request $request, string $pickupId): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:Requested,Scheduled,Picked Up,Failed,Cancelled'],
            'failureReason' => ['nullable', 'string', 'max:400'],
        ]);

        $id = $this->parseNumericId($pickupId, 'PKP-');
        $pickup = CourierPickupRequest::findOrFail($id);
        $pickup->update([
            'status' => $data['status'],
            'failure_reason' => $data['failureReason'] ?? $pickup->failure_reason,
        ]);

        if ($data['status'] === 'Failed') {
            CourierDeliveryException::create([
                'exception_code' => 'EX-' . strtoupper(Str::random(5)),
                'case_kind' => 'exception',
                'order_number' => $pickup->request_code,
                'courier_code' => $pickup->courier_code,
                'courier_name' => $pickup->courier_name ?: ucfirst($pickup->courier_code),
                'exception_type' => 'Courier Pickup Failure',
                'reason' => $data['failureReason'] ?: "Pickup request {$pickup->request_code} failed at {$pickup->pickup_location}",
                'assigned_staff' => $pickup->created_by ?: ($request->user()?->name ?? 'Admin'),
                'resolution_status' => 'Open',
                'resolution_history' => [[
                    'timestamp' => now()->toIso8601String(),
                    'status' => 'Open',
                    'actor' => $request->user()?->name ?? 'Admin',
                    'note' => $data['failureReason'] ?: 'Pickup failure recorded',
                ]],
            ]);
        }

        return response()->json([
            'ok' => true,
            'pickup' => CourierSerializer::pickupToFrontend($pickup->fresh()),
        ]);
    }

    public function saveManifest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'courierName' => ['required', 'string', 'max:120'],
            'pickupLocation' => ['required', 'string', 'max:160'],
            'shipmentIds' => ['required', 'array', 'min:1'],
        ]);

        $numericIds = array_filter(array_map(fn ($v) => $this->parseNumericId($v, 'SHP-'), $data['shipmentIds']));
        $shipments = Shipment::whereIn('id', $numericIds)->get();
        $code = $this->gateway->inferProviderCode($data['courierName']);

        $manifest = CourierManifest::create([
            'manifest_number' => 'MF-' . now()->format('ymd') . '-' . random_int(100, 999),
            'manifest_date' => now()->toDateString(),
            'courier_code' => $code,
            'courier_name' => $data['courierName'],
            'pickup_location' => $data['pickupLocation'],
            'shipment_ids' => $data['shipmentIds'],
            'shipment_count' => $shipments->count(),
            'total_cod' => $shipments->sum('cod_amount'),
            'status' => 'Ready',
            'created_by' => $request->user()?->name ?? 'Admin',
        ]);

        Shipment::whereIn('id', $numericIds)->update(['manifest_id' => $manifest->id]);

        return response()->json([
            'ok' => true,
            'manifest' => CourierSerializer::manifestToFrontend($manifest),
        ], 201);
    }

    public function handoverManifest(Request $request, string $manifestId): JsonResponse
    {
        $id = $this->parseNumericId($manifestId, 'MAN-');
        $manifest = CourierManifest::findOrFail($id);
        $staff = trim((string) $request->input('staffName', $request->user()?->name ?? 'Courier Rider'));

        $manifest->update([
            'status' => 'Handed Over',
            'handover_staff' => $staff,
            'handover_time' => now(),
            'handover_confirmed' => true,
        ]);

        $numericIds = array_filter(array_map(fn ($v) => $this->parseNumericId($v, 'SHP-'), (array) $manifest->shipment_ids));
        if (! empty($numericIds)) {
            foreach (Shipment::whereIn('id', $numericIds)->whereIn('courier_status', ['Booked', 'Pickup Requested'])->get() as $shp) {
                $timeline = is_array($shp->timeline) ? $shp->timeline : [];
                $timeline[] = [
                    'id' => 'ev-ho-' . Str::random(5),
                    'status' => 'Picked Up',
                    'timestamp' => now()->toIso8601String(),
                    'location' => $manifest->pickup_location ?: 'Merchant Hub',
                    'note' => "Manifest {$manifest->manifest_number} handed over to {$manifest->courier_name} (Staff: {$staff})",
                    'source' => 'manual',
                ];
                $shp->update([
                    'pickup_date' => now()->toDateString(),
                    'courier_status' => 'Picked Up',
                    'timeline' => $timeline,
                ]);
            }
        }

        return response()->json([
            'ok' => true,
            'manifest' => CourierSerializer::manifestToFrontend($manifest->fresh()),
        ]);
    }

    public function saveReturn(Request $request): JsonResponse
    {
        $data = $request->validate([
            'orderId' => ['required', 'integer', 'exists:orders,id'],
            'orderNumber' => ['required', 'string', 'max:60'],
            'shipmentId' => ['nullable', 'string'],
            'courierName' => ['required', 'string', 'max:120'],
            'originalConsignmentId' => ['required', 'string', 'max:100'],
            'returnConsignmentId' => ['nullable', 'string', 'max:100'],
            'customerName' => ['required', 'string', 'max:120'],
            'customerPhone' => ['required', 'string', 'max:30'],
            'returnReason' => ['required', 'string', 'max:400'],
            'assignedReceivingStaff' => ['nullable', 'string', 'max:120'],
            'linkedExchangeId' => ['nullable', 'integer'],
        ]);

        $actor = $request->user()?->name ?? 'Admin';
        $shipmentNumId = ! empty($data['shipmentId']) ? $this->parseNumericId($data['shipmentId'], 'SHP-') : null;
        $code = $this->gateway->inferProviderCode($data['courierName']);

        $record = CourierReturn::create([
            'return_code' => 'RT-' . $data['orderNumber'] . '-' . random_int(100, 999),
            'shipment_id' => $shipmentNumId ?: null,
            'order_id' => (int) $data['orderId'],
            'order_number' => $data['orderNumber'],
            'courier_code' => $code,
            'courier_name' => $data['courierName'],
            'original_consignment_id' => $data['originalConsignmentId'],
            'return_consignment_id' => $data['returnConsignmentId'] ?: ('RCN-' . random_int(100000, 999999)),
            'customer_name' => $data['customerName'],
            'customer_phone' => $data['customerPhone'],
            'return_type' => 'RTS',
            'reason' => $data['returnReason'],
            'status' => 'Initiated',
            'return_date' => now()->toDateString(),
            'assigned_receiving_staff' => $data['assignedReceivingStaff'] ?? null,
            'linked_exchange_id' => $data['linkedExchangeId'] ?? null,
            'history' => [[
                'timestamp' => now()->toIso8601String(),
                'status' => 'Initiated',
                'actor' => $actor,
                'note' => $data['returnReason'],
            ]],
        ]);

        if ($shipmentNumId) {
            Shipment::where('id', $shipmentNumId)->update(['courier_status' => 'Return Initiated']);
        }

        return response()->json([
            'ok' => true,
            'courierReturn' => CourierSerializer::courierReturnToFrontend($record),
        ], 201);
    }

    public function updateReturnStatus(Request $request, string $returnId): JsonResponse
    {
        $data = $request->validate([
            'returnStatus' => ['required', 'string', 'max:60'],
            'note' => ['nullable', 'string', 'max:400'],
        ]);

        $id = $this->parseNumericId($returnId, 'RET-');
        $ret = CourierReturn::findOrFail($id);
        $actor = $request->user()?->name ?? 'Admin';
        $history = is_array($ret->history) ? $ret->history : [];
        $history[] = [
            'timestamp' => now()->toIso8601String(),
            'status' => $data['returnStatus'],
            'actor' => $actor,
            'note' => $data['note'] ?? null,
        ];

        $updates = [
            'status' => $data['returnStatus'],
            'history' => $history,
        ];
        if (in_array($data['returnStatus'], ['Received at Warehouse', 'Inspected'], true)) {
            $updates['received_by'] = $actor;
            $updates['received_at'] = $ret->received_at ?? now();
        }
        $ret->update($updates);

        return response()->json([
            'ok' => true,
            'courierReturn' => CourierSerializer::courierReturnToFrontend($ret->fresh()),
        ]);
    }

    public function updateFailedCase(Request $request, string $caseId): JsonResponse
    {
        $id = $this->parseNumericId($caseId, 'FAIL-');
        $case = CourierDeliveryException::where('case_kind', 'failed_delivery')->findOrFail($id);

        $case->update(array_filter([
            'contact_status' => $request->input('customerContactStatus'),
            'next_action' => $request->input('nextAction'),
            'resolution_notes' => $request->input('notes'),
            'attempt_count' => $request->filled('attemptCount') ? (int) $request->input('attemptCount') : null,
        ], fn ($v) => $v !== null));

        return response()->json([
            'ok' => true,
            'failedCase' => CourierSerializer::failedDeliveryToFrontend($case->fresh()),
        ]);
    }

    public function saveException(Request $request): JsonResponse
    {
        $data = $request->validate([
            'orderId' => ['nullable', 'integer'],
            'orderNumber' => ['required', 'string', 'max:60'],
            'shipmentId' => ['nullable', 'string'],
            'courierName' => ['required', 'string', 'max:120'],
            'exceptionType' => ['required', 'string', 'max:80'],
            'description' => ['required', 'string', 'max:500'],
            'assignedStaff' => ['required', 'string', 'max:120'],
        ]);

        $shipmentNumId = ! empty($data['shipmentId']) ? $this->parseNumericId($data['shipmentId'], 'SHP-') : null;
        $record = CourierDeliveryException::create([
            'exception_code' => 'EX-' . strtoupper(Str::random(5)),
            'case_kind' => 'exception',
            'order_id' => ! empty($data['orderId']) ? (int) $data['orderId'] : null,
            'order_number' => $data['orderNumber'],
            'shipment_id' => $shipmentNumId ?: null,
            'courier_code' => $this->gateway->inferProviderCode($data['courierName']),
            'courier_name' => $data['courierName'],
            'exception_type' => $data['exceptionType'],
            'reason' => $data['description'],
            'assigned_staff' => $data['assignedStaff'],
            'resolution_status' => 'Open',
            'resolution_history' => [[
                'timestamp' => now()->toIso8601String(),
                'status' => 'Open',
                'actor' => $data['assignedStaff'],
                'note' => $data['description'],
            ]],
        ]);

        return response()->json([
            'ok' => true,
            'exception' => CourierSerializer::exceptionToFrontend($record),
        ], 201);
    }

    public function resolveException(Request $request, string $exceptionId): JsonResponse
    {
        $data = $request->validate([
            'resolutionStatus' => ['required', 'in:Open,In Progress,Resolved,Escalated'],
            'note' => ['required', 'string', 'max:500'],
        ]);

        $id = $this->parseNumericId($exceptionId, 'EXC-');
        $exc = CourierDeliveryException::findOrFail($id);
        $actor = $request->user()?->name ?? 'Admin';
        $history = is_array($exc->resolution_history) ? $exc->resolution_history : [];
        $history[] = [
            'timestamp' => now()->toIso8601String(),
            'status' => $data['resolutionStatus'],
            'actor' => $actor,
            'note' => $data['note'],
        ];

        $exc->update([
            'resolution_status' => $data['resolutionStatus'],
            'resolution_notes' => $data['note'],
            'resolution_history' => $history,
        ]);

        return response()->json([
            'ok' => true,
            'exception' => CourierSerializer::exceptionToFrontend($exc->fresh()),
        ]);
    }

    public function retryApiLog(Request $request, string $logId): JsonResponse
    {
        $id = $this->parseNumericId($logId, 'log-');
        $log = CourierApiLog::findOrFail($id);

        if ((int) $log->response_status >= 200 && (int) $log->response_status < 300) {
            return response()->json([
                'ok' => false,
                'message' => 'Retry blocked: this API request already succeeded (idempotency guard).',
            ], 422);
        }

        if ($log->operation === 'booking' && $log->order_id) {
            $active = Shipment::where('order_id', $log->order_id)->where('courier_status', '!=', 'Cancelled')->first();
            if ($active) {
                return response()->json([
                    'ok' => false,
                    'message' => "Retry blocked: Order #{$log->order_number} already has active consignment {$active->consignment_id}.",
                ], 422);
            }
        }

        $res = $this->gateway->testCourierConnection($log->courier_code);
        $log->update(['retry_count' => (int) $log->retry_count + 1]);

        return response()->json([
            'ok' => (bool) ($res['ok'] ?? false),
            'message' => $res['message'] ?? 'Retry executed.',
            'courierApiLogs' => CourierApiLog::latest()->take(200)->get()->map(fn (CourierApiLog $l) => CourierSerializer::apiLogToFrontend($l, $this->encryption))->values(),
        ], ($res['ok'] ?? false) ? 200 : 422);
    }

    public function saveSettlement(Request $request): JsonResponse
    {
        $settlement = $this->gateway->saveSettlement($request->all(), $request->user()?->name ?? 'Accountant');

        return response()->json([
            'ok' => true,
            'settlement' => CourierSerializer::settlementToFrontend($settlement),
        ]);
    }

    public function saveDeliveryMen(Request $request): JsonResponse
    {
        $data = $request->validate([
            'deliveryMen' => ['required', 'array'],
        ]);

        SystemSetting::updateOrCreate(
            ['key' => 'personal_delivery_men'],
            ['section' => 'delivery', 'value' => ['riders' => $data['deliveryMen']], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json([
            'ok' => true,
            'deliveryMen' => $data['deliveryMen'],
        ]);
    }

    public function webhook(Request $request, string $courierCode): JsonResponse
    {
        $code = $this->gateway->inferProviderCode($courierCode);
        $creds = $this->gateway->getCourierCredentials($code);
        $courier = Courier::where('code', $code)->first();
        $expectedSecret = (string) ($creds['webhook_secret'] ?? ($courier?->config_meta['webhook_secret'] ?? ''));
        $providedSecret = (string) ($request->header('X-Webhook-Secret') ?: $request->bearerToken() ?: '');

        if ($expectedSecret === '' || ! hash_equals($expectedSecret, $providedSecret)) {
            return response()->json(['ok' => false, 'error' => 'Courier webhook authentication failed.'], 401);
        }

        $data = $request->validate([
            'tracking_code' => ['nullable', 'string', 'max:100'],
            'consignment_id' => ['nullable', 'string', 'max:100'],
            'status' => ['required', 'string', 'max:60'],
            'location' => ['nullable', 'string', 'max:160'],
            'note' => ['nullable', 'string', 'max:300'],
        ]);

        $tracking = (string) ($data['tracking_code'] ?? $data['consignment_id'] ?? '');
        $status = (string) $data['status'];

        CourierApiLog::create([
            'courier_code' => $code,
            'operation' => 'webhook',
            'endpoint' => '/api/webhooks/courier/' . $code,
            'method' => 'POST',
            'request_payload' => $this->encryption->stripSecrets($data),
            'response_status' => 200,
            'response_body' => ['accepted' => true],
            'status' => 'Success',
            'duration_ms' => 0,
        ]);

        if ($tracking !== '') {
            $shipment = Shipment::where('courier_code', $code)
                ->where(fn ($q) => $q->where('tracking_code', $tracking)->orWhere('consignment_id', $tracking))
                ->first();

            if ($shipment) {
                $this->gateway->processTrackingEvent(
                    $shipment,
                    $status,
                    (string) ($data['location'] ?? 'Courier Network'),
                    (string) ($data['note'] ?? "Webhook update ({$status})"),
                    'webhook',
                    now()->toIso8601String(),
                    $data
                );
            }
        }

        return response()->json(['ok' => true, 'courier' => $code]);
    }
}
