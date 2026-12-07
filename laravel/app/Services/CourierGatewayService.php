<?php

namespace App\Services;

use App\Models\BlockList;
use App\Models\CodSettlement;
use App\Models\Courier;
use App\Models\CourierApiLog;
use App\Models\CourierDeliveryException;
use App\Models\CourierFraudCheck;
use App\Models\CourierManifest;
use App\Models\CourierPickupRequest;
use App\Models\CourierReturn;
use App\Models\Customer;
use App\Models\IntegrationProvider;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\Shipment;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class CourierGatewayService
{
    public const SUPPORTED_COURIERS = [
        'steadfast' => 'Steadfast Courier',
        'pathao' => 'Pathao Courier',
        'redx' => 'RedX Logistics',
        'ecourier' => 'eCourier',
        'sundarban' => 'Sundarban Courier Service',
        'carrybee' => 'CarryBee Delivery',
        'paperfly' => 'Paperfly (Wings)',
    ];

    public const DEFAULT_BASE_URLS = [
        'steadfast' => 'https://portal.packzy.com/api/v1',
        'pathao' => 'https://api-hermes.pathao.com/aladdin/api/v1',
        'redx' => 'https://openapi.redx.com.bd/v1.0.0-beta',
        'ecourier' => 'https://backoffice.ecourier.com.bd/api',
        'sundarban' => 'https://api.sundarbancourier.com/v1',
        'carrybee' => 'https://api.carrybee.com/v1',
        'paperfly' => 'https://api.paperfly.com.bd/api/v1',
        'bd_courier' => 'https://bdcourier.com/api',
    ];

    public const ALLOWED_HOSTS = [
        'portal.packzy.com',
        'portal.steadfast.com.bd',
        'api-hermes.pathao.com',
        'courier-api-sandbox.pathao.com',
        'openapi.redx.com.bd',
        'sandbox.redx.com.bd',
        'backoffice.ecourier.com.bd',
        'staging.ecourier.com.bd',
        'api.sundarbancourier.com',
        'api.carrybee.com',
        'api.paperfly.com.bd',
        'bdcourier.com',
    ];

    public const HIGH_RISK_THRESHOLD_PCT = 60.0;

    public function __construct(
        private readonly EncryptionService $encryption,
        private readonly IntegrationGatewayService $integrations
    ) {
    }

    public function inferProviderCode(string $nameOrCode): string
    {
        $v = strtolower(trim($nameOrCode));
        if (str_contains($v, 'steadfast')) {
            return 'steadfast';
        }
        if (str_contains($v, 'pathao')) {
            return 'pathao';
        }
        if (str_contains($v, 'redx')) {
            return 'redx';
        }
        if (str_contains($v, 'ecourier') || str_contains($v, 'e-courier')) {
            return 'ecourier';
        }
        if (str_contains($v, 'sundarban')) {
            return 'sundarban';
        }
        if (str_contains($v, 'carrybee')) {
            return 'carrybee';
        }
        if (str_contains($v, 'paperfly')) {
            return 'paperfly';
        }
        if (str_contains($v, 'personal') || str_contains($v, 'rider')) {
            return 'personal';
        }

        $slug = Str::slug($v, '_');

        return $slug !== '' ? substr($slug, 0, 40) : 'steadfast';
    }

    public function validateOutboundBaseUrl(?string $rawUrl, string $courierCode): string
    {
        $url = trim((string) $rawUrl);
        if ($url === '') {
            return self::DEFAULT_BASE_URLS[$courierCode] ?? self::DEFAULT_BASE_URLS['steadfast'];
        }

        $parsed = parse_url($url);
        if (! is_array($parsed) || strtolower((string) ($parsed['scheme'] ?? '')) !== 'https') {
            throw new RuntimeException('Courier Base URL must use a valid https:// endpoint.');
        }

        $host = strtolower((string) ($parsed['host'] ?? ''));
        if ($host === '' || in_array($host, ['localhost', '127.0.0.1', '::1', '0.0.0.0', '169.254.169.254'], true)) {
            throw new RuntimeException('Invalid or restricted courier API host.');
        }

        if (filter_var($host, FILTER_VALIDATE_IP)) {
            if (! filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                throw new RuntimeException('Private or reserved IP addresses are not allowed for outbound courier requests.');
            }
        }

        $extraAllowed = array_filter(array_map('trim', explode(',', (string) env('COURIER_ALLOWED_HOSTS', ''))));
        $allowedHosts = array_merge(self::ALLOWED_HOSTS, $extraAllowed);

        if (! in_array($host, $allowedHosts, true)) {
            throw new RuntimeException("Host '{$host}' is not in the approved BD courier provider allowlist.");
        }

        return rtrim($url, '/');
    }

    public function getCourierCredentials(string $courierCode): array
    {
        $provider = IntegrationProvider::where('provider_key', $courierCode)->first();
        if ($provider && $provider->encrypted_credentials) {
            try {
                return $this->encryption->decryptJson($provider->encrypted_credentials);
            } catch (\Throwable) {
                return [];
            }
        }

        return (array) config("services.{$courierCode}", []);
    }

    public function normalizeBdPhone(string $phone): string
    {
        $cleanPhone = preg_replace('/[^0-9]/', '', $phone) ?? '';
        if (str_starts_with($cleanPhone, '880') && strlen($cleanPhone) === 13) {
            return '0' . substr($cleanPhone, 3);
        }
        if (str_starts_with($cleanPhone, '88') && strlen($cleanPhone) === 13) {
            return '0' . substr($cleanPhone, 2);
        }

        return $cleanPhone;
    }

    public function normalizeProviderStatus(string $raw): string
    {
        $s = strtolower(trim($raw));
        if ($s === '') {
            return 'Booked';
        }
        if (str_contains($s, 'cancel')) {
            return 'Cancelled';
        }
        if (str_contains($s, 'return') && (str_contains($s, 'warehouse') || str_contains($s, 'received') || $s === 'returned')) {
            return 'Returned to Warehouse';
        }
        if (str_contains($s, 'return')) {
            return 'Return Initiated';
        }
        if (str_contains($s, 'deliver') && ! str_contains($s, 'out') && ! str_contains($s, 'fail') && ! str_contains($s, 'partial')) {
            return 'Delivered';
        }
        if (str_contains($s, 'out_for_delivery') || str_contains($s, 'out for delivery') || str_contains($s, 'delivery_ongoing')) {
            return 'Out for Delivery';
        }
        if (str_contains($s, 'fail') || str_contains($s, 'hold') || str_contains($s, 'unreachable')) {
            return 'Delivery Failed';
        }
        if (str_contains($s, 'hub') || str_contains($s, 'sorting')) {
            return 'Reached Hub';
        }
        if (str_contains($s, 'transit') || str_contains($s, 'shipped')) {
            return 'In Transit';
        }
        if (str_contains($s, 'picked') || str_contains($s, 'pickup_complete')) {
            return 'Picked Up';
        }
        if (str_contains($s, 'pickup')) {
            return 'Pickup Requested';
        }
        if (str_contains($s, 'review') || str_contains($s, 'book') || str_contains($s, 'pending') || str_contains($s, 'assigned')) {
            return 'Booked';
        }

        return 'In Transit';
    }

    public function saveCourierConfig(array $data): Courier
    {
        return DB::transaction(function () use ($data): Courier {
            $name = trim((string) ($data['name'] ?? 'Courier'));
            $code = $this->inferProviderCode((string) ($data['providerId'] ?? $data['code'] ?? $name));
            $existing = ! empty($data['id']) ? Courier::find((int) $data['id']) : Courier::where('code', $code)->first();

            $existingCreds = $this->getCourierCredentials($code);
            $mergedCreds = $existingCreds;

            $incomingApiKey = trim((string) ($data['apiKey'] ?? ''));
            if ($incomingApiKey !== '' && ! CourierSerializer::isMaskedHint($incomingApiKey)) {
                $mergedCreds['api_key'] = $incomingApiKey;
            }

            $incomingSecret = trim((string) ($data['token'] ?? $data['courierSecretKey'] ?? ''));
            if ($incomingSecret !== '' && ! CourierSerializer::isMaskedHint($incomingSecret)) {
                $mergedCreds['secret_key'] = $incomingSecret;
                $mergedCreds['token'] = $incomingSecret;
            }

            $incomingClientId = trim((string) ($data['clientId'] ?? ''));
            if ($incomingClientId !== '' && ! CourierSerializer::isMaskedHint($incomingClientId)) {
                $mergedCreds['client_id'] = $incomingClientId;
            }

            $incomingStoreId = trim((string) ($data['storeId'] ?? ''));
            if ($incomingStoreId !== '' && ! CourierSerializer::isMaskedHint($incomingStoreId)) {
                $mergedCreds['store_id'] = $incomingStoreId;
            }

            $incomingWebhookSecret = trim((string) ($data['webhookSecret'] ?? ''));
            if ($incomingWebhookSecret !== '' && ! CourierSerializer::isMaskedHint($incomingWebhookSecret)) {
                $mergedCreds['webhook_secret'] = $incomingWebhookSecret;
            }

            if (! empty($data['baseUrl'])) {
                $mergedCreds['url'] = $this->validateOutboundBaseUrl((string) $data['baseUrl'], $code);
            } elseif (empty($mergedCreds['url']) && isset(self::DEFAULT_BASE_URLS[$code])) {
                $mergedCreds['url'] = self::DEFAULT_BASE_URLS[$code];
            }

            $isDefault = (bool) ($data['isDefault'] ?? $data['is_default'] ?? false);
            if ($isDefault) {
                Courier::query()->update(['is_default' => false]);
            }

            $isActive = ($data['status'] ?? 'Active') === 'Active' || (bool) ($data['is_active'] ?? false);
            $hasCreds = ! empty($mergedCreds['api_key']) || ! empty($mergedCreds['secret_key']) || ! empty($mergedCreds['token']) || ! empty($mergedCreds['client_id']);

            $connStatus = (string) ($data['connectionStatus'] ?? ($hasCreds && $isActive ? 'Connected' : 'Disconnected'));

            $payload = [
                'code' => $code,
                'name' => $name,
                'courier_type' => (string) ($data['courierType'] ?? 'Third-Party Courier'),
                'contact' => $data['contact'] ?? null,
                'service_coverage' => $data['serviceCoverage'] ?? 'Nationwide (64 Districts)',
                'cod_available' => (bool) ($data['codAvailable'] ?? true),
                'is_active' => $isActive,
                'is_default' => $isDefault,
                'inside_dhaka_fee' => (float) ($data['defaultInsideCharge'] ?? 80),
                'sub_dhaka_fee' => (float) ($data['subDhakaCharge'] ?? 100),
                'outside_dhaka_fee' => (float) ($data['defaultOutsideCharge'] ?? 150),
                'return_charge' => (float) ($data['returnCharge'] ?? 0),
                'pickup_address' => $data['pickupAddress'] ?? null,
                'pickup_contact' => $data['pickupContact'] ?? null,
                'pickup_phone' => $data['pickupPhone'] ?? null,
                'service_areas' => is_array($data['serviceAreas'] ?? null) ? $data['serviceAreas'] : ['Dhaka', 'Chattogram', 'Sylhet'],
                'webhook_url' => $data['webhookUrl'] ?? ('/api/webhooks/courier/' . $code),
                'connection_status' => $connStatus,
                'last_sync_at' => $hasCreds ? now() : $existing?->last_sync_at,
                'config_meta' => array_merge($existing?->config_meta ?? [], [
                    'iconType' => $code,
                    'base_url' => $mergedCreds['url'] ?? null,
                    'extraParams' => $data['extraParams'] ?? null,
                    'webhook_verified' => ! empty($mergedCreds['webhook_secret']),
                ]),
            ];

            if ($existing) {
                $existing->update($payload);
                $courier = $existing->fresh();
            } else {
                $courier = Courier::create($payload);
            }

            $this->integrations->upsertProvider(
                $code,
                'courier',
                $name,
                $isActive && $hasCreds,
                'Live',
                $mergedCreds
            );

            return $courier;
        });
    }

    public function testCourierConnection(string $courierCode): array
    {
        $code = $this->inferProviderCode($courierCode);
        $courier = Courier::where('code', $code)->first();
        $creds = $this->getCourierCredentials($code);

        if ($code === 'personal') {
            return [
                'ok' => true,
                'message' => 'Personal delivery fleet operates locally via staff rider assignments.',
            ];
        }

        if (empty($creds['api_key']) && empty($creds['secret_key']) && empty($creds['token']) && empty($creds['client_id'])) {
            $endpoint = (self::DEFAULT_BASE_URLS[$code] ?? 'https://portal.packzy.com/api/v1') . '/auth-check';
            CourierApiLog::create([
                'courier_code' => $code,
                'operation' => 'handshake',
                'endpoint' => $endpoint,
                'method' => 'GET',
                'request_payload' => ['check' => 'credentials_missing'],
                'response_status' => 401,
                'response_body' => ['error' => 'Credentials not configured'],
                'status' => 'Failed',
                'duration_ms' => 5,
                'error_message' => 'API credentials are not configured',
            ]);

            if ($courier) {
                $courier->update(['connection_status' => 'Disconnected']);
            }

            return [
                'ok' => false,
                'message' => ($courier?->name ?? ucfirst($code)) . ' credentials are not configured yet.',
            ];
        }

        $baseUrl = $this->validateOutboundBaseUrl((string) ($creds['url'] ?? ''), $code);
        $start = hrtime(true);
        $statusCode = 500;
        $responseBody = [];
        $ok = false;
        $endpoint = $baseUrl;
        $errorMessage = null;

        try {
            if ($code === 'steadfast') {
                $endpoint = "{$baseUrl}/get_balance";
                $res = Http::withHeaders([
                    'Api-Key' => (string) ($creds['api_key'] ?? ''),
                    'Secret-Key' => (string) ($creds['secret_key'] ?? $creds['token'] ?? ''),
                    'Accept' => 'application/json',
                ])->timeout(12)->get($endpoint);
                $statusCode = $res->status();
                $responseBody = $res->json() ?? ['raw' => $res->body()];
                $ok = $res->successful();
            } elseif ($code === 'pathao') {
                $token = $this->obtainPathaoToken($baseUrl, $creds);
                $endpoint = "{$baseUrl}/stores";
                $res = Http::withToken($token)->acceptJson()->timeout(12)->get($endpoint);
                $statusCode = $res->status();
                $responseBody = $res->json() ?? ['raw' => $res->body()];
                $ok = $res->successful();
            } elseif ($code === 'redx') {
                $endpoint = "{$baseUrl}/areas";
                $res = Http::withHeaders([
                    'API-ACCESS-TOKEN' => 'Bearer ' . (string) ($creds['token'] ?? $creds['api_key'] ?? ''),
                    'Accept' => 'application/json',
                ])->timeout(12)->get($endpoint);
                $statusCode = $res->status();
                $responseBody = $res->json() ?? ['raw' => $res->body()];
                $ok = $res->successful();
            } elseif ($code === 'ecourier') {
                $endpoint = "{$baseUrl}/city-list";
                $res = Http::withHeaders([
                    'API-KEY' => (string) ($creds['api_key'] ?? ''),
                    'API-SECRET' => (string) ($creds['secret_key'] ?? $creds['token'] ?? ''),
                    'USER-ID' => (string) ($creds['client_id'] ?? $creds['store_id'] ?? ''),
                ])->timeout(12)->post($endpoint);
                $statusCode = $res->status();
                $responseBody = $res->json() ?? ['raw' => $res->body()];
                $ok = $res->successful();
            } else {
                $endpoint = "{$baseUrl}/health";
                $res = Http::withHeaders([
                    'Authorization' => 'Bearer ' . (string) ($creds['token'] ?? $creds['api_key'] ?? ''),
                    'Accept' => 'application/json',
                ])->timeout(10)->get($endpoint);
                $statusCode = $res->status();
                $responseBody = $res->json() ?? ['status' => $statusCode];
                $ok = $res->successful();
            }
        } catch (\Throwable $e) {
            $statusCode = 502;
            $errorMessage = $e->getMessage();
            $responseBody = ['error' => $errorMessage];
            $ok = false;
        }

        $this->logCourierCall($code, $endpoint, 'GET', ['probe' => 'handshake'], $statusCode, $responseBody, $start, 'handshake', null, null, null, $errorMessage);

        if ($courier) {
            $courier->update([
                'connection_status' => $ok ? 'Connected' : 'Error',
                'last_sync_at' => now(),
            ]);
        }

        IntegrationProvider::where('provider_key', $code)->update([
            'last_verified_at' => now(),
            'last_status' => $ok ? 'Connected' : 'Error',
        ]);

        return [
            'ok' => $ok,
            'statusCode' => $statusCode,
            'message' => $ok
                ? (($courier?->name ?? ucfirst($code)) . ' connected and verified via live carrier API.')
                : ($errorMessage ?: (($courier?->name ?? ucfirst($code)) . " returned HTTP {$statusCode}.")),
        ];
    }

    private function obtainPathaoToken(string $baseUrl, array $creds): string
    {
        $cacheKey = 'pathao_token_' . md5($baseUrl . '|' . ($creds['client_id'] ?? ''));
        $cached = Cache::get($cacheKey);
        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        $res = Http::acceptJson()->timeout(12)->post("{$baseUrl}/issue_token", [
            'client_id' => (string) ($creds['client_id'] ?? ''),
            'client_secret' => (string) ($creds['secret_key'] ?? $creds['token'] ?? ''),
            'username' => (string) ($creds['username'] ?? $creds['api_key'] ?? ''),
            'password' => (string) ($creds['password'] ?? ''),
            'grant_type' => 'password',
        ]);

        $body = $res->json() ?? [];
        $token = (string) ($body['access_token'] ?? '');
        if (! $res->successful() || $token === '') {
            throw new RuntimeException((string) ($body['message'] ?? 'Pathao authentication failed (issue_token).'));
        }

        $ttl = max(300, min(86400, (int) ($body['expires_in'] ?? 3600) - 120));
        Cache::put($cacheKey, $token, $ttl);

        return $token;
    }

    public function checkCustomerFraud(string $phone): array
    {
        $cleanPhone = $this->normalizeBdPhone($phone);
        if (strlen($cleanPhone) < 8) {
            throw new RuntimeException('Please provide a valid 11-digit Bangladesh mobile number.');
        }

        $suffix = substr($cleanPhone, -8);
        $internalOrders = Order::whereNull('deleted_at')
            ->where(function ($q) use ($cleanPhone, $suffix): void {
                $q->where('customer_phone', $cleanPhone)
                    ->orWhere('customer_phone', 'like', '%' . $suffix);
            })->get();

        $customer = Customer::where('phone', $cleanPhone)
            ->orWhere('phone', 'like', '%' . $suffix)
            ->first();

        $blockedRule = BlockList::where('is_active', true)
            ->where('type', 'phone')
            ->where(function ($q) use ($cleanPhone, $suffix): void {
                $q->where('value', $cleanPhone)->orWhere('value', 'like', '%' . $suffix);
            })->first();

        $internalDelivered = $internalOrders->where('status', 'Delivered')->count();
        $internalCancelled = $internalOrders->whereIn('status', ['Cancelled', 'Returned', 'Delivery Failed'])->count();
        $internalTotal = $internalOrders->count();

        $creds = $this->getCourierCredentials('bd_courier');
        $token = trim((string) ($creds['api_key'] ?? $creds['token'] ?? config('services.bd_courier.api_key', '')));

        $total = $internalTotal;
        $delivered = $internalDelivered;
        $cancelled = $internalCancelled;
        $courierData = [
            'steadfast' => ['delivered' => 0, 'cancelled' => 0],
            'pathao' => ['delivered' => 0, 'cancelled' => 0],
            'redx' => ['delivered' => 0, 'cancelled' => 0],
            'paperfly' => ['delivered' => 0, 'cancelled' => 0],
            'ecourier' => ['delivered' => 0, 'cancelled' => 0],
        ];
        $provider = 'internal_database';
        $notes = [];

        foreach ($internalOrders as $ord) {
            $svc = strtolower((string) ($ord->courier_service ?: $ord->courier_name));
            $key = $this->inferProviderCode($svc);
            if (isset($courierData[$key])) {
                if ($ord->status === 'Delivered') {
                    $courierData[$key]['delivered']++;
                } elseif (in_array($ord->status, ['Cancelled', 'Returned', 'Delivery Failed'], true)) {
                    $courierData[$key]['cancelled']++;
                }
            }
        }

        if ($token !== '') {
            $provider = 'bd_courier';
            $start = hrtime(true);
            $response = Http::withHeaders([
                'Authorization' => "Bearer {$token}",
                'Accept' => 'application/json',
            ])->timeout(12)->post('https://bdcourier.com/api/courier-check', [
                'phone' => $cleanPhone,
            ]);

            $body = $response->json() ?? [];
            $this->logCourierCall('bd_courier', 'https://bdcourier.com/api/courier-check', 'POST', ['phone' => $cleanPhone], $response->status(), is_array($body) ? $body : ['raw' => $response->body()], $start, 'fraud_check');

            if ($response->successful()) {
                $rawData = is_array($body['courierData'] ?? null) ? $body['courierData'] : ($body['data'] ?? []);
                $summary = is_array($rawData['summary'] ?? null) ? $rawData['summary'] : [];
                $extTotal = (int) ($summary['total_parcel'] ?? $body['total_parcel'] ?? 0);
                $extDelivered = (int) ($summary['success_parcel'] ?? $body['success_parcel'] ?? 0);
                $extCancelled = (int) ($summary['cancelled_parcel'] ?? max(0, $extTotal - $extDelivered));

                $total = max($extTotal, $internalTotal);
                $delivered = $extTotal > 0 ? $extDelivered : $internalDelivered;
                $cancelled = $extTotal > 0 ? $extCancelled : $internalCancelled;
                foreach (['steadfast', 'pathao', 'redx', 'paperfly', 'ecourier'] as $k) {
                    if (isset($rawData[$k]) && is_array($rawData[$k])) {
                        $courierData[$k] = [
                            'delivered' => (int) ($rawData[$k]['success_parcel'] ?? $rawData[$k]['delivered'] ?? $courierData[$k]['delivered']),
                            'cancelled' => (int) ($rawData[$k]['cancelled_parcel'] ?? $rawData[$k]['cancelled'] ?? $courierData[$k]['cancelled']),
                        ];
                    }
                }
                $notes[] = 'Verified via live BD Courier API + Alvina MySQL order ledger.';
            } else {
                $notes[] = 'External BD Courier check unavailable (' . ($body['message'] ?? ('HTTP ' . $response->status())) . '); showing live MySQL store order history.';
            }
        } else {
            $notes[] = 'Calculated from live Alvina MySQL store order & blocklist history (configure BD Courier token in Integrations for nationwide carrier lookup).';
        }

        $isBlacklisted = (bool) ($customer?->is_blacklisted || $blockedRule !== null);
        $ratio = $total > 0 ? round(($delivered / $total) * 100, 2) : ($isBlacklisted ? 0.0 : 100.0);

        $status = ($isBlacklisted || ($total > 0 && $ratio < self::HIGH_RISK_THRESHOLD_PCT) || $cancelled >= 3)
            ? 'High Risk'
            : ($cancelled >= 1 && $ratio < 85 ? 'Moderate' : 'Verified');

        if ($isBlacklisted) {
            $notes[] = $blockedRule?->reason ?: 'Phone number is flagged on the internal merchant blocklist.';
        }

        $record = CourierFraudCheck::create([
            'phone' => $cleanPhone,
            'provider' => $provider,
            'total_parcels' => $total,
            'delivered_parcels' => $delivered,
            'cancelled_parcels' => $cancelled,
            'success_ratio_pct' => $ratio,
            'courier_breakdown' => $courierData,
            'status' => $status,
            'checked_at' => now(),
        ]);

        return CourierSerializer::fraudCheckToFrontend($record, [
            'customerName' => $customer?->name ?? $internalOrders->first()?->customer_name,
            'isBlacklisted' => $isBlacklisted,
            'internalOrderCount' => $internalTotal,
            'notes' => $notes,
        ]);
    }

    public function dispatchShipment(
        Order $order,
        string $courierCode,
        array $overrides = [],
        bool $allowRebook = false,
        string $actor = 'Admin'
    ): Shipment {
        $code = $this->inferProviderCode($courierCode);
        if ($code !== 'personal' && ! array_key_exists($code, self::SUPPORTED_COURIERS)) {
            throw new RuntimeException("Unsupported courier partner: {$courierCode}");
        }

        return DB::transaction(function () use ($order, $code, $overrides, $allowRebook, $actor): Shipment {
            $existingActive = Shipment::where('order_id', $order->id)
                ->where('courier_status', '!=', 'Cancelled')
                ->first();

            if ($existingActive && ! $allowRebook) {
                throw new RuntimeException("Duplicate booking blocked: Order #{$order->order_number} already has active consignment {$existingActive->consignment_id}.");
            }

            $recipientName = trim((string) ($overrides['recipient_name'] ?? $order->customer_name));
            $recipientPhone = trim((string) ($overrides['recipient_phone'] ?? $order->customer_phone));
            $recipientAddress = trim((string) ($overrides['recipient_address'] ?? $order->shipping_address));

            if ($recipientPhone === '' || $recipientAddress === '') {
                throw new RuntimeException("Validation failed for Order #{$order->order_number}: Customer phone and delivery address are required.");
            }

            $courierName = $code === 'personal'
                ? (string) ($overrides['courier_name'] ?? 'Personal Delivery')
                : (Courier::where('code', $code)->value('name') ?: (self::SUPPORTED_COURIERS[$code] ?? ucfirst($code)));

            $courier = $code === 'personal'
                ? null
                : Courier::firstOrCreate(['code' => $code], ['name' => $courierName, 'is_active' => true]);

            $codAmount = isset($overrides['cod_amount'])
                ? max(0.0, (float) $overrides['cod_amount'])
                : ($order->payment_method === 'COD' ? max(0.0, (float) ($order->due_amount > 0 ? $order->due_amount : $order->total_amount)) : 0.0);

            $weightGrams = max(100, (int) ($overrides['weight_grams'] ?? ((float) ($overrides['parcel_weight_kg'] ?? 0.5) * 1000)));
            $weightKg = round($weightGrams / 1000, 2);

            $creds = $code === 'personal' ? [] : $this->getCourierCredentials($code);
            $trackingCode = trim((string) ($overrides['manual_tracking_code'] ?? ''));
            $consignmentId = trim((string) ($overrides['manual_consignment_id'] ?? ''));
            $rawResponse = [];

            if ($code === 'personal') {
                $trackingCode = $trackingCode ?: ('PER-' . strtoupper(Str::random(7)));
                $consignmentId = $consignmentId ?: $trackingCode;
                $rawResponse = ['mode' => 'personal_rider'];
            } elseif ($consignmentId === '') {
                if ($code === 'steadfast' && ! empty($creds['api_key']) && ! empty($creds['secret_key'] ?? $creds['token'])) {
                    $baseUrl = $this->validateOutboundBaseUrl((string) ($creds['url'] ?? ''), 'steadfast');
                    $payload = [
                        'invoice' => $order->order_number,
                        'recipient_name' => $recipientName,
                        'recipient_phone' => $recipientPhone,
                        'recipient_address' => $recipientAddress,
                        'cod_amount' => $codAmount,
                        'note' => (string) ($overrides['special_instructions'] ?? $order->notes ?? ''),
                    ];
                    $start = hrtime(true);
                    $res = Http::withHeaders([
                        'Api-Key' => (string) $creds['api_key'],
                        'Secret-Key' => (string) ($creds['secret_key'] ?? $creds['token']),
                        'Content-Type' => 'application/json',
                    ])->timeout(15)->post("{$baseUrl}/create_order", $payload);

                    $rawResponse = $res->json() ?? ['status' => $res->status()];
                    $this->logCourierCall($code, "{$baseUrl}/create_order", 'POST', $payload, $res->status(), $rawResponse, $start, 'booking', $order->id, $order->order_number);

                    if (! $res->successful() || empty($rawResponse['consignment']['consignment_id'])) {
                        throw new RuntimeException((string) ($rawResponse['message'] ?? 'Steadfast parcel booking failed.'));
                    }
                    $consignmentId = (string) $rawResponse['consignment']['consignment_id'];
                    $trackingCode = (string) ($rawResponse['consignment']['tracking_code'] ?? $consignmentId);
                } elseif ($code === 'pathao' && ! empty($creds['client_id']) && ! empty($creds['secret_key'] ?? $creds['token'])) {
                    $baseUrl = $this->validateOutboundBaseUrl((string) ($creds['url'] ?? ''), 'pathao');
                    $token = $this->obtainPathaoToken($baseUrl, $creds);
                    $payload = [
                        'store_id' => (int) ($creds['store_id'] ?? 1),
                        'merchant_order_id' => $order->order_number,
                        'recipient_name' => $recipientName,
                        'recipient_phone' => $recipientPhone,
                        'recipient_address' => $recipientAddress,
                        'recipient_city' => (int) ($overrides['city_id'] ?? 1),
                        'recipient_zone' => (int) ($overrides['zone_id'] ?? 1),
                        'delivery_type' => 48,
                        'item_type' => 2,
                        'special_instruction' => (string) ($overrides['special_instructions'] ?? $order->notes ?? ''),
                        'item_quantity' => max(1, (int) $order->items()->sum('quantity')),
                        'item_weight' => $weightKg,
                        'amount_to_collect' => $codAmount,
                    ];
                    $start = hrtime(true);
                    $res = Http::withToken($token)->acceptJson()->timeout(15)->post("{$baseUrl}/orders", $payload);
                    $rawResponse = $res->json() ?? ['status' => $res->status()];
                    $this->logCourierCall($code, "{$baseUrl}/orders", 'POST', $payload, $res->status(), $rawResponse, $start, 'booking', $order->id, $order->order_number);

                    $consignmentId = (string) ($rawResponse['data']['consignment_id'] ?? '');
                    if (! $res->successful() || $consignmentId === '') {
                        throw new RuntimeException((string) ($rawResponse['message'] ?? 'Pathao parcel booking failed.'));
                    }
                    $trackingCode = $consignmentId;
                } elseif ($code === 'redx' && ! empty($creds['token'] ?? $creds['api_key'])) {
                    $baseUrl = $this->validateOutboundBaseUrl((string) ($creds['url'] ?? ''), 'redx');
                    $payload = [
                        'customer_name' => $recipientName,
                        'customer_phone' => $recipientPhone,
                        'delivery_area' => (string) ($overrides['area'] ?? $order->area ?? 'Dhaka'),
                        'delivery_area_id' => (int) ($overrides['area_id'] ?? 1),
                        'customer_address' => $recipientAddress,
                        'merchant_invoice_id' => $order->order_number,
                        'cash_collection_amount' => $codAmount,
                        'parcel_weight' => $weightGrams,
                        'instruction' => (string) ($overrides['special_instructions'] ?? $order->notes ?? ''),
                    ];
                    $start = hrtime(true);
                    $res = Http::withHeaders([
                        'API-ACCESS-TOKEN' => 'Bearer ' . (string) ($creds['token'] ?? $creds['api_key']),
                        'Content-Type' => 'application/json',
                    ])->timeout(15)->post("{$baseUrl}/parcel", $payload);

                    $rawResponse = $res->json() ?? ['status' => $res->status()];
                    $this->logCourierCall($code, "{$baseUrl}/parcel", 'POST', $payload, $res->status(), $rawResponse, $start, 'booking', $order->id, $order->order_number);

                    $trackingCode = (string) ($rawResponse['tracking_id'] ?? '');
                    if (! $res->successful() || $trackingCode === '') {
                        throw new RuntimeException((string) ($rawResponse['message'] ?? 'RedX parcel booking failed.'));
                    }
                    $consignmentId = $trackingCode;
                } else {
                    throw new RuntimeException("Live API credentials are required to dispatch via {$courierName}. Configure credentials in Courier Accounts or supply a manual consignment ID.");
                }
            } else {
                $trackingCode = $trackingCode ?: $consignmentId;
                $rawResponse = ['mode' => 'manual_consignment'];
            }

            if ($existingActive && $allowRebook) {
                $oldTimeline = is_array($existingActive->timeline) ? $existingActive->timeline : [];
                $oldTimeline[] = [
                    'id' => 'ev-rebook-' . Str::random(6),
                    'status' => 'Cancelled',
                    'providerStatus' => 'cancelled',
                    'timestamp' => now()->toIso8601String(),
                    'location' => 'Merchant Dispatch Desk',
                    'note' => "Replaced by rebooking ({$consignmentId}) by {$actor}",
                    'source' => 'manual',
                ];
                $existingActive->update([
                    'courier_status' => 'Cancelled',
                    'timeline' => $oldTimeline,
                ]);
            }

            $linkedExchange = OrderExchange::where('replacement_order_id', $order->id)->first();
            $exchangeLocked = (bool) ($linkedExchange && $linkedExchange->delivery_status_locked && ! $linkedExchange->received_accepted);

            $nowIso = now()->toIso8601String();
            $initialTimeline = [[
                'id' => 'ev-book-' . Str::random(6),
                'status' => 'Booked',
                'providerStatus' => 'in_review',
                'timestamp' => $nowIso,
                'location' => 'Merchant Dispatch Desk',
                'note' => "Parcel booked with {$courierName} ({$consignmentId}) by {$actor}",
                'source' => 'api',
            ]];

            $shipment = Shipment::create([
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'linked_exchange_id' => $linkedExchange?->id,
                'exchange_leg' => $linkedExchange ? 'replacement' : null,
                'exchange_delivery_locked' => $exchangeLocked,
                'courier_code' => $code,
                'courier_name' => $courier?->name ?? $courierName,
                'tracking_code' => $trackingCode,
                'consignment_id' => $consignmentId,
                'recipient_name' => $recipientName,
                'recipient_phone' => $recipientPhone,
                'recipient_address' => $recipientAddress,
                'district' => (string) ($overrides['district'] ?? $order->district ?? ''),
                'area' => (string) ($overrides['area'] ?? $order->area ?? ''),
                'parcel_weight_kg' => $weightKg,
                'cod_amount' => $codAmount,
                'delivery_charge' => (float) ($overrides['delivery_charge'] ?? $order->delivery_fee ?? 0),
                'courier_status' => 'Booked',
                'provider_raw_status' => 'in_review',
                'shipment_date' => now()->toDateString(),
                'shipped_at' => now(),
                'last_tracking_update' => now(),
                'last_sync_timestamp' => now(),
                'booked_by' => $actor,
                'raw_response' => $this->encryption->stripSecrets($rawResponse),
                'timeline' => $initialTimeline,
            ]);

            $order->update([
                'courier_name' => $courierName,
                'courier_service' => $courierName,
                'tracking_code' => $trackingCode,
                'courier_consignment_id' => $consignmentId,
                'courier_status' => 'Sent to Courier',
                'courier_sent_at' => now(),
                'status' => in_array($order->status, ['Pending', 'Confirmed', 'RTS'], true) ? 'Shipped' : $order->status,
            ]);

            return $shipment;
        });
    }

    public function refreshShipmentStatus(Shipment $shipment): array
    {
        $code = (string) $shipment->courier_code;
        $creds = $this->getCourierCredentials($code);
        if (empty($creds)) {
            return ['updated' => false, 'reason' => "No API credentials configured for {$code}."];
        }

        try {
            $baseUrl = $this->validateOutboundBaseUrl((string) ($creds['url'] ?? ''), $code);
            $start = hrtime(true);
            $rawStatus = null;
            $body = [];
            $endpoint = $baseUrl;

            if ($code === 'steadfast' && ! empty($creds['api_key']) && ! empty($creds['secret_key'] ?? $creds['token'])) {
                $endpoint = "{$baseUrl}/status_by_cid/{$shipment->consignment_id}";
                $res = Http::withHeaders([
                    'Api-Key' => (string) $creds['api_key'],
                    'Secret-Key' => (string) ($creds['secret_key'] ?? $creds['token']),
                ])->timeout(10)->get($endpoint);
                $body = $res->json() ?? [];
                $this->logCourierCall('steadfast', $endpoint, 'GET', [], $res->status(), $body, $start, 'tracking', $shipment->order_id, $shipment->order_number);
                if ($res->successful() && ! empty($body['delivery_status'])) {
                    $rawStatus = (string) $body['delivery_status'];
                }
            } elseif ($code === 'pathao' && ! empty($creds['client_id'])) {
                $token = $this->obtainPathaoToken($baseUrl, $creds);
                $endpoint = "{$baseUrl}/orders/{$shipment->consignment_id}/info";
                $res = Http::withToken($token)->acceptJson()->timeout(10)->get($endpoint);
                $body = $res->json() ?? [];
                $this->logCourierCall('pathao', $endpoint, 'GET', [], $res->status(), $body, $start, 'tracking', $shipment->order_id, $shipment->order_number);
                if ($res->successful() && ! empty($body['data']['order_status'])) {
                    $rawStatus = (string) $body['data']['order_status'];
                }
            } elseif ($code === 'redx' && ! empty($creds['token'] ?? $creds['api_key'])) {
                $endpoint = "{$baseUrl}/parcel/info/{$shipment->tracking_code}";
                $res = Http::withHeaders([
                    'API-ACCESS-TOKEN' => 'Bearer ' . (string) ($creds['token'] ?? $creds['api_key']),
                ])->timeout(10)->get($endpoint);
                $body = $res->json() ?? [];
                $this->logCourierCall('redx', $endpoint, 'GET', [], $res->status(), $body, $start, 'tracking', $shipment->order_id, $shipment->order_number);
                if ($res->successful() && ! empty($body['parcel']['status'])) {
                    $rawStatus = (string) $body['parcel']['status'];
                }
            }

            if ($rawStatus === null) {
                return ['updated' => false, 'reason' => "Live endpoint returned no status change for {$shipment->consignment_id}."];
            }

            $result = $this->processTrackingEvent(
                $shipment,
                $rawStatus,
                (string) ($shipment->district ?: 'Courier Network'),
                'Synced live status from carrier API',
                'api',
                now()->toIso8601String(),
                $body
            );

            return ['updated' => true, 'shipment' => $result['shipment'], 'exchangeLocked' => $result['exchangeLocked']];
        } catch (\Throwable $e) {
            $shipment->update([
                'last_sync_timestamp' => now(),
                'sync_error_details' => $e->getMessage(),
            ]);

            return ['updated' => false, 'reason' => $e->getMessage()];
        }
    }

    public function processTrackingEvent(
        Shipment $shipment,
        string $rawStatus,
        string $location,
        string $note,
        string $source = 'api',
        ?string $eventTimestamp = null,
        array $rawPayload = []
    ): array {
        $timestamp = $eventTimestamp ?: now()->toIso8601String();
        if ($source === 'webhook') {
            $dedupeKey = 'wh_dedupe_' . md5("{$shipment->courier_code}:{$shipment->consignment_id}:{$rawStatus}:{$timestamp}");
            if (Cache::has($dedupeKey)) {
                return [
                    'ok' => true,
                    'duplicate' => true,
                    'exchangeLocked' => (bool) $shipment->exchange_delivery_locked,
                    'shipment' => $shipment,
                    'message' => 'Duplicate webhook event ignored safely.',
                ];
            }
            Cache::put($dedupeKey, true, now()->addHours(12));
        }

        $normalized = $this->normalizeProviderStatus($rawStatus);
        $linkedExchange = $shipment->linked_exchange_id
            ? OrderExchange::find($shipment->linked_exchange_id)
            : OrderExchange::where('replacement_order_id', $shipment->order_id)->first();

        $exchangeLocked = (bool) (
            ($shipment->exchange_delivery_locked || ($linkedExchange && $linkedExchange->delivery_status_locked && ! $linkedExchange->received_accepted))
            && $normalized === 'Delivered'
        );

        $effectiveStatus = $exchangeLocked ? 'Out for Delivery' : $normalized;
        $eventNote = $exchangeLocked
            ? "{$note} [EXCHANGE LOCK HELD: Replacement reached customer, awaiting physical original item receiving & acceptance before Delivered unlocks]"
            : $note;

        $timeline = is_array($shipment->timeline) ? $shipment->timeline : [];
        $timeline[] = [
            'id' => 'trk-' . Str::random(8),
            'status' => $normalized,
            'providerStatus' => $rawStatus,
            'timestamp' => $timestamp,
            'location' => $location,
            'note' => $eventNote,
            'source' => $source,
            'rawResponse' => $this->encryption->stripSecrets($rawPayload),
        ];

        $raw = is_array($shipment->raw_response) ? $shipment->raw_response : [];
        if ($exchangeLocked) {
            $raw['tracking_status'] = 'Replacement Delivered — Exchange Locked';
        }

        $shipment->update([
            'courier_status' => $effectiveStatus,
            'provider_raw_status' => $rawStatus,
            'courier_remarks' => $eventNote,
            'webhook_verified' => $shipment->webhook_verified || $source === 'webhook',
            'delivered_at' => ($effectiveStatus === 'Delivered' && ! $exchangeLocked) ? now() : $shipment->delivered_at,
            'last_tracking_update' => now(),
            'last_sync_timestamp' => now(),
            'sync_error_details' => null,
            'raw_response' => $raw,
            'timeline' => $timeline,
        ]);

        if ($order = $shipment->order) {
            $orderUpdates = ['courier_status' => $effectiveStatus];
            if ($effectiveStatus === 'Delivered' && ! $exchangeLocked && ! $order->is_exchange) {
                $orderUpdates['status'] = 'Delivered';
            } elseif ($effectiveStatus === 'Cancelled' && $order->status !== 'Delivered') {
                $orderUpdates['status'] = 'Cancelled';
            }
            $order->update($orderUpdates);
        }

        if ($normalized === 'Delivery Failed') {
            $existingCase = CourierDeliveryException::where('case_kind', 'failed_delivery')
                ->where('order_id', $shipment->order_id)
                ->first();
            if ($existingCase) {
                $existingCase->update([
                    'attempt_count' => $existingCase->attempt_count + 1,
                    'last_attempt_at' => now(),
                    'reason' => $note ?: $existingCase->reason,
                ]);
            } else {
                CourierDeliveryException::create([
                    'exception_code' => 'FAIL-' . strtoupper(Str::random(6)),
                    'case_kind' => 'failed_delivery',
                    'order_id' => $shipment->order_id,
                    'order_number' => $shipment->order_number,
                    'shipment_id' => $shipment->id,
                    'courier_code' => $shipment->courier_code,
                    'courier_name' => $shipment->courier_name ?: ucfirst($shipment->courier_code),
                    'customer_name' => $shipment->recipient_name,
                    'customer_phone' => $shipment->recipient_phone,
                    'exception_type' => 'Delivery Attempt Failure',
                    'reason' => $note ?: 'Courier reported failed delivery attempt',
                    'attempt_count' => 1,
                    'last_attempt_at' => now(),
                    'contact_status' => 'Not Contacted',
                    'next_action' => 'Contact Customer',
                    'resolution_status' => 'Open',
                ]);
            }
        }

        return [
            'ok' => true,
            'duplicate' => false,
            'exchangeLocked' => $exchangeLocked,
            'shipment' => $shipment->fresh(),
            'message' => $exchangeLocked
                ? 'Tracking updated, but Two-Way Exchange Delivery Lock remains held until original item is physically accepted.'
                : "Shipment {$shipment->consignment_id} updated to {$effectiveStatus}.",
        ];
    }

    public function cancelShipment(Shipment $shipment, string $actor = 'Admin', string $reason = 'Cancelled from Shipments Console'): Shipment
    {
        if (in_array($shipment->courier_status, ['Delivered', 'Cancelled'], true)) {
            throw new RuntimeException("Cannot cancel shipment in {$shipment->courier_status} state.");
        }

        $timeline = is_array($shipment->timeline) ? $shipment->timeline : [];
        $timeline[] = [
            'id' => 'ev-cancel-' . Str::random(6),
            'status' => 'Cancelled',
            'providerStatus' => 'cancelled',
            'timestamp' => now()->toIso8601String(),
            'location' => 'Merchant Admin',
            'note' => "{$reason} (by {$actor})",
            'source' => 'manual',
        ];

        $shipment->update([
            'courier_status' => 'Cancelled',
            'courier_remarks' => $reason,
            'timeline' => $timeline,
        ]);

        if ($order = $shipment->order) {
            $order->update([
                'courier_status' => 'Cancelled',
            ]);
        }

        return $shipment->fresh();
    }

    public function saveSettlement(array $data, string $actor = 'Accountant'): CodSettlement
    {
        $courierName = trim((string) ($data['courierName'] ?? $data['courier_name'] ?? 'Steadfast Courier'));
        $courierCode = $this->inferProviderCode($courierName);
        $totalDue = max(0.0, (float) ($data['totalCodDue'] ?? $data['total_cod_collected'] ?? 0));
        $deliveryCharges = max(0.0, (float) ($data['deliveryCharges'] ?? $data['courier_charges'] ?? 0));
        $returnCharges = max(0.0, (float) ($data['returnCharges'] ?? $data['return_charges'] ?? 0));
        $otherAdjustments = max(0.0, (float) ($data['otherAdjustments'] ?? $data['other_adjustments'] ?? 0));
        $netAmount = max(0.0, $totalDue - $deliveryCharges - $returnCharges - $otherAdjustments);
        $received = max(0.0, (float) ($data['totalReceived'] ?? $data['received_amount'] ?? 0));
        $pendingCod = max(0.0, $netAmount - $received);
        $difference = round($netAmount - $received, 2);

        $status = $pendingCod <= 0 ? 'Reconciled' : ($received > 0 ? 'Partial' : 'Pending');

        $existing = ! empty($data['id']) ? CodSettlement::find((int) $data['id']) : null;
        $history = is_array($existing?->audit_history) ? $existing->audit_history : [];
        $history[] = [
            'timestamp' => now()->toIso8601String(),
            'action' => $existing ? 'Updated COD Settlement' : 'Recorded COD Settlement',
            'actor' => $actor,
            'note' => (string) ($data['notes'] ?? ''),
        ];

        $attrs = [
            'settlement_no' => (string) ($data['settlementCode'] ?? $existing?->settlement_no ?? ('SET-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)))),
            'courier_code' => $courierCode,
            'courier_name' => $courierName,
            'consignment_count' => (int) ($data['consignmentCount'] ?? count($data['orderIds'] ?? [])),
            'total_cod_collected' => $totalDue,
            'courier_charges' => $deliveryCharges,
            'return_charges' => $returnCharges,
            'other_adjustments' => $otherAdjustments,
            'net_payable' => $netAmount,
            'received_amount' => $received,
            'pending_cod' => $pendingCod,
            'difference' => $difference,
            'status' => $status,
            'reconciliation_status' => (string) ($data['reconciliationStatus'] ?? ($pendingCod <= 0 ? 'Matched' : 'Missing COD')),
            'reference_no' => $data['referenceId'] ?? $data['reference_no'] ?? null,
            'payment_channel' => $data['paymentChannel'] ?? 'Bank',
            'order_ids' => is_array($data['orderIds'] ?? null) ? array_map('intval', $data['orderIds']) : [],
            'settled_at' => $data['settlementDate'] ?? now(),
            'notes' => $data['notes'] ?? null,
            'recorded_by' => $actor,
            'audit_history' => $history,
        ];

        if ($existing) {
            $existing->update($attrs);

            return $existing->fresh();
        }

        return CodSettlement::create($attrs);
    }

    private function logCourierCall(
        string $courierCode,
        string $endpoint,
        string $method,
        array $payload,
        int $statusCode,
        array $body,
        int $startHrTime,
        string $operation = 'api',
        ?int $orderId = null,
        ?string $orderNumber = null,
        ?string $idempotencyKey = null,
        ?string $errorMessage = null
    ): void {
        CourierApiLog::create([
            'courier_code' => $courierCode,
            'operation' => $operation,
            'order_id' => $orderId,
            'order_number' => $orderNumber,
            'idempotency_key' => $idempotencyKey,
            'endpoint' => $endpoint,
            'method' => $method,
            'request_payload' => $this->encryption->stripSecrets($payload),
            'response_status' => $statusCode,
            'response_body' => $this->encryption->stripSecrets($body),
            'status' => $statusCode >= 200 && $statusCode < 300 ? 'Success' : 'Failed',
            'duration_ms' => (int) round((hrtime(true) - $startHrTime) / 1_000_000),
            'error_message' => $errorMessage,
        ]);
    }
}
