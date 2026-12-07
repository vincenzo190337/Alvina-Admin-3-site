<?php

namespace App\Services;

use App\Models\CodSettlement;
use App\Models\Courier;
use App\Models\CourierApiLog;
use App\Models\CourierDeliveryException;
use App\Models\CourierFraudCheck;
use App\Models\CourierManifest;
use App\Models\CourierPickupRequest;
use App\Models\CourierReturn;
use App\Models\IntegrationProvider;
use App\Models\Shipment;

class CourierSerializer
{
    public static function maskSecret(?string $value): ?string
    {
        if ($value === null || trim($value) === '') {
            return null;
        }
        $trimmed = trim($value);
        $len = strlen($trimmed);
        if ($len <= 4) {
            return str_repeat('*', $len);
        }
        if ($len <= 8) {
            return substr($trimmed, 0, 2) . str_repeat('*', $len - 4) . substr($trimmed, -2);
        }

        return substr($trimmed, 0, 4) . str_repeat('*', min(8, $len - 6)) . substr($trimmed, -2);
    }

    public static function isMaskedHint(?string $value): bool
    {
        if ($value === null) {
            return false;
        }

        return str_contains($value, '****') || str_contains($value, '••••');
    }

    public static function courierToFrontend(Courier $c, ?IntegrationProvider $provider = null, ?array $decryptedCreds = null): array
    {
        $meta = is_array($c->config_meta) ? $c->config_meta : [];
        $creds = $decryptedCreds ?? [];

        $apiKeyRaw = (string) ($creds['api_key'] ?? '');
        $secretRaw = (string) ($creds['secret_key'] ?? $creds['api_secret'] ?? $creds['token'] ?? $creds['password'] ?? '');
        $clientIdRaw = (string) ($creds['client_id'] ?? $creds['username'] ?? '');
        $storeIdRaw = (string) ($creds['store_id'] ?? '');
        $baseUrlRaw = (string) ($creds['url'] ?? $creds['base_url'] ?? ($meta['base_url'] ?? ''));

        $hasCreds = $apiKeyRaw !== '' || $secretRaw !== '' || $clientIdRaw !== '' || ($provider !== null && ! empty($provider->encrypted_credentials));

        $connStatus = $c->connection_status ?: ($hasCreds && $c->is_active ? 'Connected' : 'Disconnected');
        if ($provider?->last_status === 'Error') {
            $connStatus = 'Error';
        }

        return array_filter([
            'id' => (int) $c->id,
            'name' => $c->name,
            'providerId' => $c->code,
            'iconType' => $meta['iconType'] ?? $c->code,
            'courierType' => $c->courier_type ?: 'Third-Party Courier',
            'contact' => $c->contact ?? ($meta['contact'] ?? ''),
            'serviceCoverage' => $c->service_coverage ?? ($meta['service_coverage'] ?? 'Nationwide (64 Districts)'),
            'codAvailable' => (bool) ($c->cod_available ?? true),
            'isDefault' => (bool) $c->is_default,
            'defaultInsideCharge' => (float) ($c->inside_dhaka_fee ?? 80),
            'defaultOutsideCharge' => (float) ($c->outside_dhaka_fee ?? 150),
            'returnCharge' => (float) ($c->return_charge ?? 0),
            'pickupAddress' => $c->pickup_address,
            'pickupContact' => $c->pickup_contact,
            'pickupPhone' => $c->pickup_phone,
            'serviceAreas' => is_array($c->service_areas) ? $c->service_areas : ['Dhaka', 'Chattogram', 'Sylhet'],
            'webhookUrl' => $c->webhook_url ?: ('/api/webhooks/courier/' . $c->code),
            'webhookVerified' => (bool) ($meta['webhook_verified'] ?? ! empty($creds['webhook_secret'])),
            'connectionStatus' => $connStatus,
            'lastSyncAt' => $c->last_sync_at?->toIso8601String() ?? $provider?->last_verified_at?->toIso8601String(),
            'apiKey' => self::maskSecret($apiKeyRaw),
            'token' => self::maskSecret($secretRaw),
            'clientId' => $clientIdRaw !== '' ? $clientIdRaw : null,
            'storeId' => $storeIdRaw !== '' ? $storeIdRaw : null,
            'baseUrl' => $baseUrlRaw !== '' ? $baseUrlRaw : null,
            'hasCredentials' => $hasCreds,
            'extraParams' => $meta['extraParams'] ?? null,
            'status' => $c->is_active ? 'Active' : 'Inactive',
        ], fn ($v) => $v !== null);
    }

    public static function shipmentToFrontend(Shipment $s): array
    {
        $order = $s->relationLoaded('order') ? $s->order : $s->order()->first();
        $raw = is_array($s->raw_response) ? $s->raw_response : [];
        $timeline = is_array($s->timeline) ? $s->timeline : [];

        return array_filter([
            'id' => 'SHP-' . $s->id,
            'numericId' => (int) $s->id,
            'orderId' => (int) $s->order_id,
            'orderNumber' => $s->order_number ?: ($order?->order_number ?: (string) $s->order_id),
            'customerName' => $s->recipient_name,
            'customerPhone' => $s->recipient_phone,
            'deliveryAddress' => $s->recipient_address,
            'district' => $s->district ?: ($order?->district ?? null),
            'area' => $s->area ?: ($order?->area ?? null),
            'orderSource' => $order?->source ?? 'Manual',
            'courierId' => $s->courier_code,
            'courierName' => $s->courier_name ?: ($order?->courier_service ?: ($order?->courier_name ?: ucfirst($s->courier_code))),
            'consignmentId' => $s->consignment_id ?: ($s->tracking_code ?: ('SHP-' . $s->id)),
            'trackingCode' => $s->tracking_code ?: ($s->consignment_id ?: ''),
            'shipmentDate' => $s->shipment_date?->format('Y-m-d') ?? $s->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'pickupDate' => $s->pickup_date?->format('Y-m-d'),
            'parcelWeightKg' => (float) ($s->parcel_weight_kg ?? 0.5),
            'codAmount' => (float) ($s->cod_amount ?? 0),
            'deliveryCharge' => (float) ($s->delivery_charge ?? 0),
            'shipmentStatus' => $s->courier_status ?: 'Booked',
            'trackingStatus' => $s->exchange_delivery_locked && ($s->provider_raw_status === 'delivered' || $s->courier_status === 'Out for Delivery')
                ? ($raw['tracking_status'] ?? $s->courier_status)
                : ($s->courier_status ?: 'Booked'),
            'providerRawStatus' => $s->provider_raw_status,
            'courierRemarks' => $s->courier_remarks,
            'lastTrackingUpdate' => $s->last_tracking_update?->toIso8601String() ?? $s->updated_at?->toIso8601String(),
            'lastSyncTimestamp' => $s->last_sync_timestamp?->toIso8601String(),
            'syncErrorDetails' => $s->sync_error_details,
            'timeline' => $timeline,
            'manifestId' => $s->manifest_id ? ('MAN-' . $s->manifest_id) : null,
            'pickupRequestId' => $s->pickup_request_id ? ('PKP-' . $s->pickup_request_id) : null,
            'linkedExchangeId' => $s->linked_exchange_id ? (int) $s->linked_exchange_id : null,
            'exchangeLeg' => $s->exchange_leg,
            'exchangeDeliveryLocked' => (bool) $s->exchange_delivery_locked,
            'apiResponseSummary' => $raw['summary'] ?? ($s->consignment_id ? 'Booked · CN ' . $s->consignment_id : null),
            'bookedBy' => $s->booked_by ?? 'Admin',
            'createdAt' => $s->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $s->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], fn ($v) => $v !== null);
    }

    public static function pickupToFrontend(CourierPickupRequest $p): array
    {
        return array_filter([
            'id' => 'PKP-' . $p->id,
            'numericId' => (int) $p->id,
            'pickupReferenceId' => $p->request_code,
            'courierId' => $p->courier_code,
            'courierName' => $p->courier_name ?: ucfirst($p->courier_code),
            'pickupMode' => $p->pickup_mode ?: 'Manual',
            'pickupLocation' => $p->pickup_location ?: 'Head Office Warehouse',
            'pickupAddress' => $p->pickup_address ?: '',
            'pickupContact' => $p->pickup_contact ?: '',
            'pickupPhone' => $p->pickup_phone ?: '',
            'shipmentIds' => is_array($p->shipment_ids) ? $p->shipment_ids : [],
            'status' => $p->status ?: 'Requested',
            'pickupDate' => $p->pickup_date?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'failureReason' => $p->failure_reason,
            'notes' => $p->notes,
            'createdAt' => $p->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'createdBy' => $p->created_by ?: 'Admin',
        ], fn ($v) => $v !== null);
    }

    public static function manifestToFrontend(CourierManifest $m): array
    {
        return array_filter([
            'id' => 'MAN-' . $m->id,
            'numericId' => (int) $m->id,
            'manifestNumber' => $m->manifest_number,
            'manifestDate' => $m->manifest_date?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'courierName' => $m->courier_name,
            'pickupLocation' => $m->pickup_location ?: 'Head Office Dispatch Desk',
            'shipmentIds' => is_array($m->shipment_ids) ? $m->shipment_ids : [],
            'shipmentCount' => (int) $m->shipment_count,
            'totalCod' => (float) $m->total_cod,
            'status' => $m->status ?: 'Ready',
            'handoverStaff' => $m->handover_staff,
            'handoverTime' => $m->handover_time?->toIso8601String(),
            'handoverConfirmed' => (bool) $m->handover_confirmed,
            'createdAt' => $m->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'createdBy' => $m->created_by ?: 'Admin',
        ], fn ($v) => $v !== null);
    }

    public static function courierReturnToFrontend(CourierReturn $r): array
    {
        return array_filter([
            'id' => 'RET-' . $r->id,
            'numericId' => (int) $r->id,
            'returnCode' => $r->return_code,
            'orderId' => (int) ($r->order_id ?? 0),
            'orderNumber' => $r->order_number ?: (string) ($r->order_id ?? ''),
            'shipmentId' => $r->shipment_id ? ('SHP-' . $r->shipment_id) : null,
            'courierName' => $r->courier_name ?: ucfirst((string) $r->courier_code),
            'originalConsignmentId' => $r->original_consignment_id ?: '',
            'returnConsignmentId' => $r->return_consignment_id ?: $r->return_code,
            'customerName' => $r->customer_name ?: '',
            'customerPhone' => $r->customer_phone ?: '',
            'returnReason' => $r->reason ?: 'Customer return',
            'returnStatus' => $r->status ?: 'Initiated',
            'returnDate' => $r->return_date?->format('Y-m-d') ?? $r->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'actualArrival' => $r->received_at?->format('Y-m-d'),
            'assignedReceivingStaff' => $r->assigned_receiving_staff,
            'receivedBy' => $r->received_by,
            'linkedExchangeId' => $r->linked_exchange_id ? (int) $r->linked_exchange_id : null,
            'history' => is_array($r->history) ? $r->history : [],
        ], fn ($v) => $v !== null);
    }

    public static function failedDeliveryToFrontend(CourierDeliveryException $e): array
    {
        return array_filter([
            'id' => 'FAIL-' . $e->id,
            'numericId' => (int) $e->id,
            'orderId' => (int) ($e->order_id ?? 0),
            'orderNumber' => $e->order_number ?: (string) ($e->order_id ?? ''),
            'shipmentId' => $e->shipment_id ? ('SHP-' . $e->shipment_id) : null,
            'courierName' => $e->courier_name,
            'customerName' => $e->customer_name ?: '',
            'customerPhone' => $e->customer_phone ?: '',
            'failedReason' => $e->reason,
            'attemptCount' => (int) ($e->attempt_count ?: 1),
            'lastAttemptDate' => $e->last_attempt_at?->format('Y-m-d') ?? $e->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'customerContactStatus' => $e->contact_status ?: 'Not Contacted',
            'nextAction' => $e->next_action ?: 'Contact Customer',
            'notes' => $e->resolution_notes,
            'updatedAt' => $e->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], fn ($v) => $v !== null);
    }

    public static function exceptionToFrontend(CourierDeliveryException $e): array
    {
        return array_filter([
            'id' => 'EXC-' . $e->id,
            'numericId' => (int) $e->id,
            'exceptionCode' => $e->exception_code,
            'orderId' => (int) ($e->order_id ?? 0),
            'orderNumber' => $e->order_number ?: (string) ($e->order_id ?? ''),
            'shipmentId' => $e->shipment_id ? ('SHP-' . $e->shipment_id) : null,
            'courierName' => $e->courier_name,
            'exceptionType' => $e->exception_type,
            'description' => $e->reason,
            'createdDate' => $e->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'assignedStaff' => $e->assigned_staff ?: 'Delivery Manager',
            'resolutionStatus' => $e->resolution_status ?: 'Open',
            'resolutionNotes' => $e->resolution_notes,
            'resolutionHistory' => is_array($e->resolution_history) ? $e->resolution_history : [],
        ], fn ($v) => $v !== null);
    }

    public static function apiLogToFrontend(CourierApiLog $l, EncryptionService $encryption): array
    {
        return array_filter([
            'id' => 'log-' . $l->id,
            'numericId' => (int) $l->id,
            'provider' => $l->courier_code,
            'operation' => $l->operation ?: 'api',
            'endpoint' => $l->endpoint,
            'method' => $l->method,
            'requestPayload' => $encryption->stripSecrets($l->request_payload ?? []),
            'responsePayload' => $encryption->stripSecrets($l->response_body ?? []),
            'statusCode' => (int) ($l->response_status ?? ($l->status === 'Success' ? 200 : 400)),
            'timestamp' => $l->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'durationMs' => (int) ($l->duration_ms ?? 0),
            'orderId' => $l->order_id ? (int) $l->order_id : null,
            'orderNumber' => $l->order_number,
            'idempotencyKey' => $l->idempotency_key,
            'retryCount' => (int) ($l->retry_count ?? 0),
            'errorMessage' => $l->error_message,
        ], fn ($v) => $v !== null);
    }

    public static function settlementToFrontend(CodSettlement $st): array
    {
        $status = match ($st->status) {
            'Reconciled', 'Full Settled' => 'Full Settled',
            'Partial' => 'Partial',
            default => 'Pending',
        };

        return array_filter([
            'id' => (int) $st->id,
            'settlementCode' => $st->settlement_no,
            'courierName' => $st->courier_name ?: ucfirst($st->courier_code),
            'consignmentCount' => (int) ($st->consignment_count ?: count($st->order_ids ?? [])),
            'totalCodDue' => (float) $st->total_cod_collected,
            'deliveryCharges' => (float) $st->courier_charges,
            'returnCharges' => (float) ($st->return_charges ?? 0),
            'otherAdjustments' => (float) ($st->other_adjustments ?? 0),
            'netAmount' => (float) $st->net_payable,
            'totalReceived' => (float) $st->received_amount,
            'pendingCod' => (float) ($st->pending_cod ?? max(0, (float) $st->net_payable - (float) $st->received_amount)),
            'difference' => (float) ($st->difference ?? ((float) $st->net_payable - (float) $st->received_amount)),
            'settlementDate' => $st->settled_at?->format('Y-m-d') ?? $st->created_at?->format('Y-m-d') ?? now()->format('Y-m-d'),
            'referenceId' => $st->reference_no ?: $st->settlement_no,
            'paymentChannel' => $st->payment_channel ?: 'Bank',
            'status' => $status,
            'orderIds' => is_array($st->order_ids) ? $st->order_ids : [],
            'reconciliationStatus' => $st->reconciliation_status ?: ($status === 'Full Settled' ? 'Matched' : 'Missing COD'),
            'notes' => $st->notes,
            'recordedBy' => $st->recorded_by ?: 'Accountant',
            'auditHistory' => is_array($st->audit_history) ? $st->audit_history : [],
        ], fn ($v) => $v !== null);
    }

    public static function fraudCheckToFrontend(CourierFraudCheck $f, array $internalMeta = []): array
    {
        $breakdown = is_array($f->courier_breakdown) ? $f->courier_breakdown : [];
        $normalizeCourierRow = static function (string $key) use ($breakdown): array {
            $row = $breakdown[$key] ?? ($breakdown[ucfirst($key)] ?? []);
            if (! is_array($row)) {
                return ['delivered' => 0, 'cancelled' => 0];
            }

            return [
                'delivered' => (int) ($row['delivered'] ?? $row['success_parcel'] ?? 0),
                'cancelled' => (int) ($row['cancelled'] ?? $row['cancel_parcel'] ?? 0),
            ];
        };

        $ratio = (float) $f->success_ratio_pct;
        $riskLevel = match (true) {
            $f->status === 'High Risk' || ($f->total_parcels > 0 && $ratio < 60) => 'High',
            $f->total_parcels > 0 && $ratio < 85 => 'Moderate',
            default => 'Safe',
        };

        return [
            'id' => (int) $f->id,
            'phone' => $f->phone,
            'provider' => $f->provider,
            'customerName' => $internalMeta['customerName'] ?? null,
            'isBlacklisted' => (bool) ($internalMeta['isBlacklisted'] ?? false),
            'internalOrderCount' => (int) ($internalMeta['internalOrderCount'] ?? $f->total_parcels),
            'totalParcels' => (int) $f->total_parcels,
            'delivered' => (int) $f->delivered_parcels,
            'cancelled' => (int) $f->cancelled_parcels,
            'deliveryRate' => (int) round($ratio),
            'riskLevel' => $riskLevel,
            'status' => $f->status,
            'courierBreakdown' => [
                'steadfast' => $normalizeCourierRow('steadfast'),
                'pathao' => $normalizeCourierRow('pathao'),
                'redx' => $normalizeCourierRow('redx'),
                'paperfly' => $normalizeCourierRow('paperfly'),
                'ecourier' => $normalizeCourierRow('ecourier'),
            ],
            'recommendation' => $internalMeta['recommendation'] ?? ($riskLevel === 'High'
                ? 'High cancellation risk detected. Require advance delivery charge or full prepayment before dispatching.'
                : ($riskLevel === 'Moderate'
                    ? 'Moderate return risk. Verify address by phone and confirm delivery charge upfront.'
                    : 'Healthy delivery acceptance record across connected sources.')),
            'notes' => $internalMeta['notes'] ?? [],
            'checkedAt' => $f->checked_at?->toIso8601String() ?? $f->created_at?->toIso8601String(),
        ];
    }
}
