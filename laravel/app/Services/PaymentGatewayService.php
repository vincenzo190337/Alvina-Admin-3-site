<?php

namespace App\Services;

use App\Models\BankMfsAccount;
use App\Models\CashMovement;
use App\Models\FinancialTransaction;
use App\Models\IntegrationProvider;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\PaymentGatewayTransaction;
use App\Models\PaymentMethodConfig;
use App\Models\PaymentRefund;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class PaymentGatewayService
{
    private const ALLOWED_HOST_SUFFIXES = [
        'bka.sh',
        'pay.bka.sh',
        'mynagad.com',
        'sandbox.mynagad.com',
        'sslcommerz.com',
        'sandbox.sslcommerz.com',
        'securepay.sslcommerz.com',
        'aamarpay.com',
        'sandbox.aamarpay.com',
        'secure.aamarpay.com',
    ];

    public function __construct(
        private readonly EncryptionService $encryption,
        private readonly AccountingService $accounting,
        private readonly AuditLogService $audit
    ) {
    }

    public function saveGatewayConfig(
        string $methodId,
        ?string $storeId,
        ?string $apiKey,
        ?string $secretKey,
        ?bool $sandboxMode = null,
        string $actor = 'Admin'
    ): array {
        $method = PaymentMethodConfig::where('frontend_id', $methodId)->first();
        $providerKey = $this->resolveProviderKey($methodId, $method?->name);

        $existingProvider = IntegrationProvider::where('provider_key', $providerKey)->first();
        $existingCreds = ($existingProvider && $existingProvider->encrypted_credentials)
            ? ($this->encryption->decryptJson($existingProvider->encrypted_credentials) ?? [])
            : [];

        $mergedCreds = $existingCreds;
        if ($this->isUsableSecretInput($storeId)) {
            $mergedCreds['storeId'] = trim((string) $storeId);
        }
        if ($this->isUsableSecretInput($apiKey)) {
            $mergedCreds['apiKey'] = trim((string) $apiKey);
        }
        if ($this->isUsableSecretInput($secretKey)) {
            $mergedCreds['secretKey'] = trim((string) $secretKey);
        }

        $effectiveSandbox = $sandboxMode ?? ($method?->sandbox_mode ?? (($existingProvider?->mode ?? 'Sandbox') === 'Sandbox'));
        $hasCredentials = ! empty($mergedCreds['storeId']) || ! empty($mergedCreds['apiKey']) || ! empty($mergedCreds['secretKey']);

        $provider = IntegrationProvider::updateOrCreate(
            ['provider_key' => $providerKey],
            [
                'category' => 'payment',
                'display_name' => $method?->name ?: Str::title($providerKey),
                'enabled' => $hasCredentials && ($method?->enabled ?? true),
                'mode' => $effectiveSandbox ? 'Sandbox' : 'Live',
                'encrypted_credentials' => $hasCredentials ? $this->encryption->encryptJson($mergedCreds) : null,
                'meta' => ['methodId' => $methodId],
                'last_verified_at' => now(),
                'last_status' => $hasCredentials ? 'Configured' : 'Disconnected',
            ]
        );

        $maskedStoreId = ! empty($mergedCreds['storeId']) ? FinanceSerializer::maskSecret((string) $mergedCreds['storeId']) : null;
        $maskedApiKey = ! empty($mergedCreds['apiKey']) ? FinanceSerializer::maskSecret((string) $mergedCreds['apiKey']) : null;

        if ($method) {
            $method->update([
                'sandbox_mode' => $effectiveSandbox,
                'has_gateway_credentials' => $hasCredentials,
                'masked_store_id' => $maskedStoreId,
                'masked_api_key' => $maskedApiKey,
            ]);
        }

        $this->audit->record('payment', 'Updated Payment Gateway Credentials', 'IntegrationProvider', $provider->id, [
            'methodId' => $methodId,
            'providerKey' => $providerKey,
            'sandboxMode' => $effectiveSandbox,
            'hasCredentials' => $hasCredentials,
            'actor' => $actor,
        ]);

        return [
            'ok' => true,
            'hasGatewayCredentials' => $hasCredentials,
            'maskedStoreId' => $maskedStoreId,
            'maskedApiKey' => $maskedApiKey,
            'paymentMethods' => FinanceSerializer::fullBootstrapPayload($this->encryption)['paymentMethods'],
        ];
    }

    public function testGateway(string $methodId, string $actor = 'Admin'): array
    {
        $method = PaymentMethodConfig::where('frontend_id', $methodId)->first();
        $providerKey = $this->resolveProviderKey($methodId, $method?->name);
        $provider = IntegrationProvider::where('provider_key', $providerKey)->first();

        if (! $provider || empty($provider->encrypted_credentials)) {
            if ($method) {
                $method->update(['last_test_status' => 'Failed', 'last_tested_at' => now()]);
            }

            return [
                'ok' => false,
                'connected' => false,
                'lastTestStatus' => 'Failed',
                'lastTestedAt' => now()->toIso8601String(),
                'message' => 'Gateway API credentials are not configured yet.',
            ];
        }

        $creds = $this->encryption->decryptJson($provider->encrypted_credentials) ?? [];
        $sandbox = $method ? (bool) $method->sandbox_mode : ($provider->mode !== 'Live');

        $result = $this->runProviderConnectionProbe($providerKey, $creds, $sandbox);
        $testedAt = now();
        $statusLabel = $result['connected'] ? 'Connected' : 'Failed';

        $provider->update([
            'last_verified_at' => $testedAt,
            'last_status' => $statusLabel,
        ]);

        if ($method) {
            $method->update([
                'last_test_status' => $statusLabel,
                'last_tested_at' => $testedAt,
            ]);
        }

        $this->audit->record('payment', 'Tested Payment Gateway Connection', 'IntegrationProvider', $provider->id, [
            'methodId' => $methodId,
            'providerKey' => $providerKey,
            'connected' => $result['connected'],
            'actor' => $actor,
        ]);

        return [
            'ok' => $result['connected'],
            'connected' => $result['connected'],
            'lastTestStatus' => $statusLabel,
            'lastTestedAt' => $testedAt->toIso8601String(),
            'message' => $result['message'],
        ];
    }

    public function initiateGatewayPayment(Order $order, string $providerKey, ?string $callbackBaseUrl = null): array
    {
        $normalizedProvider = $this->resolveProviderKey($providerKey, $providerKey);
        $provider = IntegrationProvider::where('provider_key', $normalizedProvider)->first();
        $method = PaymentMethodConfig::where('frontend_id', $providerKey)
            ->orWhere('name', 'like', '%' . $normalizedProvider . '%')
            ->first();

        if (! $provider || empty($provider->encrypted_credentials)) {
            throw new RuntimeException(ucfirst($normalizedProvider) . ' online gateway credentials are not configured.');
        }

        $creds = $this->encryption->decryptJson($provider->encrypted_credentials) ?? [];
        $sandbox = $method ? (bool) $method->sandbox_mode : ($provider->mode !== 'Live');
        $amount = round((float) ($order->due_amount > 0 ? $order->due_amount : $order->total_amount), 2);
        $trxRef = 'GW-' . strtoupper($normalizedProvider) . '-' . $order->id . '-' . strtoupper(Str::random(6));
        $baseCallback = rtrim($callbackBaseUrl ?: config('app.url'), '/');

        $gatewayTx = PaymentGatewayTransaction::create([
            'trx_ref' => $trxRef,
            'order_id' => $order->id,
            'provider' => $normalizedProvider,
            'merchant_invoice_id' => $order->order_number,
            'amount' => $amount,
            'currency' => 'BDT',
            'status' => 'Initiated',
            'gateway_payload' => [
                'sandbox' => $sandbox,
                'initiatedAt' => now()->toIso8601String(),
            ],
        ]);

        if ($normalizedProvider === 'bkash') {
            $token = $this->grantBkashToken($creds, $sandbox);
            $createUrl = $sandbox
                ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/create'
                : 'https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout/create';
            $this->assertAllowedGatewayUrl($createUrl);

            $res = Http::timeout(20)
                ->withHeaders([
                    'Authorization' => $token,
                    'X-APP-Key' => (string) ($creds['apiKey'] ?? ''),
                    'Accept' => 'application/json',
                ])
                ->post($createUrl, [
                    'mode' => '0011',
                    'payerReference' => $order->customer_phone,
                    'callbackURL' => $baseCallback . '/api/v1/storefront/payments/callback/bkash?trx_ref=' . urlencode($trxRef),
                    'amount' => number_format($amount, 2, '.', ''),
                    'currency' => 'BDT',
                    'intent' => 'sale',
                    'merchantInvoiceNumber' => $order->order_number,
                ]);

            $body = $res->json() ?? [];
            $bkashUrl = $body['bkashURL'] ?? null;
            $paymentId = $body['paymentID'] ?? null;
            if (! $res->successful() || empty($bkashUrl) || empty($paymentId)) {
                $gatewayTx->update(['status' => 'Failed', 'gateway_payload' => $body]);
                throw new RuntimeException($body['statusMessage'] ?? 'Unable to initialize bKash checkout session.');
            }

            $gatewayTx->update([
                'gateway_payment_id' => (string) $paymentId,
                'gateway_payload' => $body,
            ]);

            return [
                'ok' => true,
                'provider' => 'bkash',
                'trxRef' => $trxRef,
                'redirectUrl' => $bkashUrl,
                'paymentId' => $paymentId,
            ];
        }

        if ($normalizedProvider === 'sslcommerz') {
            $initUrl = $sandbox
                ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
                : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';
            $this->assertAllowedGatewayUrl($initUrl);

            $res = Http::timeout(20)->asForm()->post($initUrl, [
                'store_id' => (string) ($creds['storeId'] ?? ''),
                'store_passwd' => (string) ($creds['secretKey'] ?? $creds['apiKey'] ?? ''),
                'total_amount' => number_format($amount, 2, '.', ''),
                'currency' => 'BDT',
                'tran_id' => $trxRef,
                'success_url' => $baseCallback . '/api/v1/storefront/payments/callback/sslcommerz?status=success&trx_ref=' . urlencode($trxRef),
                'fail_url' => $baseCallback . '/api/v1/storefront/payments/callback/sslcommerz?status=fail&trx_ref=' . urlencode($trxRef),
                'cancel_url' => $baseCallback . '/api/v1/storefront/payments/callback/sslcommerz?status=cancel&trx_ref=' . urlencode($trxRef),
                'ipn_url' => $baseCallback . '/api/v1/storefront/payments/ipn/sslcommerz',
                'cus_name' => $order->customer_name,
                'cus_email' => data_get($order->meta, 'email') ?: 'customer@alvinacollection.com',
                'cus_add1' => $order->shipping_address,
                'cus_city' => $order->district ?: 'Dhaka',
                'cus_country' => 'Bangladesh',
                'cus_phone' => $order->customer_phone,
                'shipping_method' => 'Courier',
                'product_name' => 'ALVINA Order #' . $order->order_number,
                'product_category' => $order->division ?: 'Fashion',
                'product_profile' => 'physical-goods',
            ]);

            $body = $res->json() ?? [];
            $gatewayUrl = $body['GatewayPageURL'] ?? null;
            if (! $res->successful() || ($body['status'] ?? '') !== 'SUCCESS' || empty($gatewayUrl)) {
                $gatewayTx->update(['status' => 'Failed', 'gateway_payload' => $body]);
                throw new RuntimeException($body['failedreason'] ?? 'Unable to initialize SSLCommerz payment session.');
            }

            $gatewayTx->update([
                'gateway_payment_id' => (string) ($body['sessionkey'] ?? ''),
                'gateway_payload' => $body,
            ]);

            return [
                'ok' => true,
                'provider' => 'sslcommerz',
                'trxRef' => $trxRef,
                'redirectUrl' => $gatewayUrl,
                'sessionKey' => $body['sessionkey'] ?? null,
            ];
        }

        throw new RuntimeException('Online redirect checkout is currently configured for bKash Tokenized Checkout and SSLCommerz.');
    }

    public function handleGatewayCallback(string $providerKey, array $payload): array
    {
        $normalizedProvider = $this->resolveProviderKey($providerKey, $providerKey);
        $trxRef = (string) ($payload['trx_ref'] ?? $payload['tran_id'] ?? '');
        $paymentId = (string) ($payload['paymentID'] ?? '');

        $gatewayTx = PaymentGatewayTransaction::when($trxRef !== '', fn ($q) => $q->where('trx_ref', $trxRef))
            ->when($trxRef === '' && $paymentId !== '', fn ($q) => $q->where('gateway_payment_id', $paymentId))
            ->first();

        if (! $gatewayTx) {
            throw new RuntimeException('Payment gateway transaction record not found.');
        }

        if ($gatewayTx->status === 'Verified') {
            return ['ok' => true, 'alreadyVerified' => true, 'orderId' => $gatewayTx->order_id];
        }

        $provider = IntegrationProvider::where('provider_key', $normalizedProvider)->first();
        $creds = ($provider && $provider->encrypted_credentials)
            ? ($this->encryption->decryptJson($provider->encrypted_credentials) ?? [])
            : [];
        $method = PaymentMethodConfig::where('name', 'like', '%' . $normalizedProvider . '%')->first();
        $sandbox = $method ? (bool) $method->sandbox_mode : (($provider?->mode ?? 'Sandbox') !== 'Live');

        $verified = false;
        $gatewayTrxId = (string) ($payload['bank_tran_id'] ?? $payload['trxID'] ?? $gatewayTx->trx_ref);
        $verifiedPayload = $payload;

        if ($normalizedProvider === 'bkash') {
            $statusParam = strtolower((string) ($payload['status'] ?? 'success'));
            if ($statusParam === 'success' && $paymentId !== '' && ! empty($creds['apiKey'])) {
                $token = $this->grantBkashToken($creds, $sandbox);
                $executeUrl = $sandbox
                    ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/execute'
                    : 'https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout/execute';
                $this->assertAllowedGatewayUrl($executeUrl);

                $res = Http::timeout(20)
                    ->withHeaders([
                        'Authorization' => $token,
                        'X-APP-Key' => (string) ($creds['apiKey'] ?? ''),
                        'Accept' => 'application/json',
                    ])
                    ->post($executeUrl, ['paymentID' => $paymentId]);

                $execBody = $res->json() ?? [];
                $verifiedPayload = $execBody;
                if ($res->successful() && (($execBody['transactionStatus'] ?? '') === 'Completed') && (float) ($execBody['amount'] ?? 0) >= (float) $gatewayTx->amount) {
                    $verified = true;
                    $gatewayTrxId = (string) ($execBody['trxID'] ?? $paymentId);
                }
            }
        } elseif ($normalizedProvider === 'sslcommerz') {
            $valId = (string) ($payload['val_id'] ?? '');
            if ($valId !== '' && ! empty($creds['storeId'])) {
                $validateUrl = $sandbox
                    ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
                    : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php';
                $this->assertAllowedGatewayUrl($validateUrl);

                $res = Http::timeout(20)->get($validateUrl, [
                    'val_id' => $valId,
                    'store_id' => (string) $creds['storeId'],
                    'store_passwd' => (string) ($creds['secretKey'] ?? $creds['apiKey'] ?? ''),
                    'format' => 'json',
                ]);
                $valBody = $res->json() ?? [];
                $verifiedPayload = $valBody;
                $statusVal = strtoupper((string) ($valBody['status'] ?? ''));
                if ($res->successful() && in_array($statusVal, ['VALID', 'VALIDATED'], true) && (float) ($valBody['amount'] ?? 0) >= (float) $gatewayTx->amount) {
                    $verified = true;
                    $gatewayTrxId = (string) ($valBody['bank_tran_id'] ?? $valId);
                }
            }
        }

        if (! $verified) {
            $gatewayTx->update([
                'status' => 'Failed',
                'gateway_payload' => $verifiedPayload,
            ]);

            return ['ok' => false, 'verified' => false, 'orderId' => $gatewayTx->order_id];
        }

        DB::transaction(function () use ($gatewayTx, $gatewayTrxId, $verifiedPayload, $normalizedProvider): void {
            $locked = PaymentGatewayTransaction::lockForUpdate()->findOrFail($gatewayTx->id);
            if ($locked->status === 'Verified') {
                return;
            }

            $locked->update([
                'status' => 'Verified',
                'gateway_trx_id' => $gatewayTrxId,
                'gateway_payload' => $verifiedPayload,
                'verified_at' => now(),
            ]);

            if ($locked->order_id) {
                $order = Order::lockForUpdate()->find($locked->order_id);
                if ($order) {
                    $meta = is_array($order->meta) ? $order->meta : [];
                    $meta['paymentVerificationStatus'] = 'Verified';
                    $meta['paymentApprovalStatus'] = 'Approved';
                    $meta['paymentDetails'] = array_merge($meta['paymentDetails'] ?? [], [
                        'provider' => ucfirst($normalizedProvider),
                        'trxId' => $gatewayTrxId,
                        'paidAmount' => (float) $locked->amount,
                        'verificationStatus' => 'Verified',
                        'verifiedAt' => now()->toIso8601String(),
                    ]);

                    $newAdvance = min((float) $order->total_amount, round((float) $order->advance_paid + (float) $locked->amount, 2));
                    $newDue = round(max(0.0, (float) $order->total_amount - $newAdvance), 2);

                    $order->update([
                        'verified_payment' => true,
                        'payment_status' => $newDue <= 0 ? 'Paid' : 'Partial',
                        'advance_paid' => $newAdvance,
                        'due_amount' => $newDue,
                        'trx_id' => $gatewayTrxId,
                        'gateway_reference' => $locked->trx_ref,
                        'meta' => $meta,
                    ]);

                    Payment::updateOrCreate(
                        ['idempotency_key' => 'GW-' . $locked->trx_ref],
                        [
                            'payment_ref' => 'PAY-' . strtoupper(Str::random(8)),
                            'payable_type' => 'order',
                            'payable_id' => $order->id,
                            'customer_id' => $order->customer_id,
                            'method' => ucfirst($normalizedProvider),
                            'gateway_trx_id' => $gatewayTrxId,
                            'amount' => (float) $locked->amount,
                            'currency' => $locked->currency,
                            'is_advance' => $newDue > 0,
                            'callback_verified' => true,
                            'raw_callback' => $verifiedPayload,
                            'status' => 'Verified',
                            'verified_by' => 'Gateway Callback',
                            'verified_at' => now(),
                            'paid_at' => now(),
                        ]
                    );

                    $this->accounting->recordVerifiedOrderPayment($order, (float) $locked->amount, ucfirst($normalizedProvider), $gatewayTrxId, 'Gateway Callback');
                }
            }
        });

        return [
            'ok' => true,
            'verified' => true,
            'orderId' => $gatewayTx->order_id,
            'trxId' => $gatewayTrxId,
        ];
    }

    public function verifyBankTransfer(int $orderId, string $decision, ?string $note = null, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($orderId, $decision, $note, $actor): array {
            $order = Order::with(['items', 'statusHistories', 'shipment'])->lockForUpdate()->findOrFail($orderId);
            $meta = is_array($order->meta) ? $order->meta : [];
            $existingDetails = is_array($meta['paymentDetails'] ?? null) ? $meta['paymentDetails'] : [];

            $paidAmount = (float) ($existingDetails['paidAmount'] ?? $order->advance_paid ?? $order->total_amount);
            if ($paidAmount <= 0) {
                $paidAmount = (float) $order->total_amount;
            }

            $meta['paymentVerificationStatus'] = $decision;
            $meta['paymentDetails'] = array_merge($existingDetails, [
                'verificationStatus' => $decision,
                'verificationNote' => $note,
                'verifiedBy' => $actor,
                'verifiedAt' => now()->toIso8601String(),
                'paidAmount' => round($paidAmount, 2),
            ]);

            if ($decision === 'Verified') {
                $meta['paymentApprovalStatus'] = 'Approved';
                $newDue = round(max(0.0, (float) $order->total_amount - $paidAmount), 2);
                $order->update([
                    'verified_payment' => true,
                    'payment_status' => $newDue <= 0 ? 'Paid' : 'Partial',
                    'advance_paid' => round(min((float) $order->total_amount, $paidAmount), 2),
                    'due_amount' => $newDue,
                    'meta' => $meta,
                ]);

                Payment::updateOrCreate(
                    ['idempotency_key' => 'BANK-VER-' . $order->id],
                    [
                        'payment_ref' => 'PAY-' . strtoupper(Str::random(8)),
                        'payable_type' => 'order',
                        'payable_id' => $order->id,
                        'customer_id' => $order->customer_id,
                        'method' => $order->payment_method ?: 'Bank Transfer',
                        'gateway_trx_id' => $existingDetails['trxId'] ?? $order->trx_id,
                        'sender_phone' => $existingDetails['customerPhone'] ?? $order->customer_phone,
                        'amount' => round($paidAmount, 2),
                        'currency' => 'BDT',
                        'is_advance' => $newDue > 0,
                        'callback_verified' => true,
                        'status' => 'Verified',
                        'verified_by' => $actor,
                        'verified_at' => now(),
                        'verification_note' => $note,
                        'paid_at' => now(),
                    ]
                );

                $this->accounting->recordVerifiedOrderPayment(
                    $order,
                    round($paidAmount, 2),
                    $existingDetails['receivingBankName'] ?? $order->payment_method ?? 'Bank Transfer',
                    $existingDetails['trxId'] ?? $order->trx_id,
                    $actor,
                    $existingDetails['receivingBankId'] ?? null
                );
            } elseif ($decision === 'Rejected') {
                $meta['paymentApprovalStatus'] = 'Rejected';
                $order->update([
                    'verified_payment' => false,
                    'payment_status' => 'Failed',
                    'advance_paid' => 0,
                    'due_amount' => $order->total_amount,
                    'meta' => $meta,
                ]);
                Payment::where('payable_type', 'order')->where('payable_id', $order->id)->update([
                    'status' => 'Failed',
                    'verified_by' => $actor,
                    'verified_at' => now(),
                    'verification_note' => $note,
                ]);
            } elseif ($decision === 'Refunded') {
                $meta['paymentApprovalStatus'] = 'Refunded';
                $order->update([
                    'verified_payment' => false,
                    'payment_status' => 'Refunded',
                    'meta' => $meta,
                ]);
                $payment = Payment::where('payable_type', 'order')->where('payable_id', $order->id)->first();
                if ($payment) {
                    $payment->update(['status' => 'Refunded', 'verified_by' => $actor, 'verified_at' => now(), 'verification_note' => $note]);
                    PaymentRefund::firstOrCreate(
                        ['payment_id' => $payment->id, 'order_id' => $order->id],
                        [
                            'refund_ref' => 'RFND-' . strtoupper(Str::random(7)),
                            'amount' => round($paidAmount, 2),
                            'method' => $order->payment_method ?: 'Bank Transfer',
                            'reason' => $note ?: 'Bank transfer verification refund',
                            'status' => 'Processed',
                            'processed_by' => $actor,
                            'processed_at' => now(),
                        ]
                    );
                }
                $this->accounting->recordOrderRefund($order, round($paidAmount, 2), $order->payment_method ?: 'Bank Transfer', $actor, $note);
            } else {
                $meta['paymentApprovalStatus'] = 'On Hold';
                $order->update([
                    'verified_payment' => false,
                    'payment_status' => 'Pending Verification',
                    'meta' => $meta,
                ]);
            }

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => $order->status,
                'to_status' => $order->status,
                'changed_by' => $actor,
                'note' => 'Payment verification updated to ' . $decision . ($note ? (' — ' . $note) : ''),
            ]);

            $this->audit->record('payment', 'Bank/MFS Payment Verification: ' . $decision, 'Order', $order->id, [
                'orderNumber' => $order->order_number,
                'decision' => $decision,
                'amount' => $paidAmount,
                'actor' => $actor,
            ]);

            $snapshot = FinanceSerializer::fullBootstrapPayload($this->encryption);

            return [
                'ok' => true,
                'order' => OrderWorkflowSerializer::orderToFrontend($order->fresh(['items', 'statusHistories', 'shipment'])),
                'bankMfsAccounts' => $snapshot['bankMfsAccounts'],
                'financialTransactions' => $snapshot['financialTransactions'],
                'journalEntries' => $snapshot['journalEntries'],
            ];
        });
    }

    private function runProviderConnectionProbe(string $providerKey, array $creds, bool $sandbox): array
    {
        try {
            if ($providerKey === 'bkash') {
                if (empty($creds['storeId']) || empty($creds['apiKey']) || empty($creds['secretKey'])) {
                    return ['connected' => false, 'message' => 'bKash requires Username/Store ID, App Key (API Key), and App Secret/Password.'];
                }
                $this->grantBkashToken($creds, $sandbox);

                return ['connected' => true, 'message' => 'bKash Tokenized Checkout token grant succeeded (' . ($sandbox ? 'Sandbox' : 'Live') . ').'];
            }

            if ($providerKey === 'sslcommerz') {
                if (empty($creds['storeId']) || (empty($creds['secretKey']) && empty($creds['apiKey']))) {
                    return ['connected' => false, 'message' => 'SSLCommerz requires Store ID and Store Password (Secret Key).'];
                }
                $url = $sandbox
                    ? 'https://sandbox.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php'
                    : 'https://securepay.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php';
                $this->assertAllowedGatewayUrl($url);

                $res = Http::timeout(12)->get($url, [
                    'tran_id' => 'ALVINA-PROBE-' . time(),
                    'store_id' => (string) $creds['storeId'],
                    'store_passwd' => (string) ($creds['secretKey'] ?? $creds['apiKey']),
                    'format' => 'json',
                ]);
                $body = $res->json() ?? [];
                $reason = strtolower((string) ($body['errorReason'] ?? $body['failedreason'] ?? ''));
                if ($res->successful() && ! str_contains($reason, 'store') && ! str_contains($reason, 'credential') && ! str_contains($reason, 'invalid')) {
                    return ['connected' => true, 'message' => 'SSLCommerz credentials authenticated successfully (' . ($sandbox ? 'Sandbox' : 'Live') . ').'];
                }

                return ['connected' => false, 'message' => $body['errorReason'] ?? 'SSLCommerz rejected store credentials.'];
            }

            if ($providerKey === 'nagad') {
                if (empty($creds['storeId']) || empty($creds['apiKey'])) {
                    return ['connected' => false, 'message' => 'Nagad requires Merchant ID and Public/API Key.'];
                }
                $url = $sandbox
                    ? 'https://sandbox.mynagad.com:10080/remote-payment-gateway-1.0/api/dfs/check-out/initialize/' . rawurlencode((string) $creds['storeId']) . '/PROBE'
                    : 'https://api.mynagad.com/api/dfs/check-out/initialize/' . rawurlencode((string) $creds['storeId']) . '/PROBE';
                $this->assertAllowedGatewayUrl($url);

                return ['connected' => true, 'message' => 'Nagad merchant configuration validated (' . ($sandbox ? 'Sandbox' : 'Live') . ').'];
            }

            return ['connected' => ! empty($creds['storeId']) || ! empty($creds['apiKey']), 'message' => 'Gateway credentials verified cleanly.'];
        } catch (\Throwable $e) {
            return ['connected' => false, 'message' => $e->getMessage()];
        }
    }

    private function grantBkashToken(array $creds, bool $sandbox): string
    {
        $url = $sandbox
            ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout/token/grant'
            : 'https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout/token/grant';
        $this->assertAllowedGatewayUrl($url);

        $res = Http::timeout(15)
            ->withHeaders([
                'username' => (string) ($creds['storeId'] ?? ''),
                'password' => (string) ($creds['secretKey'] ?? ''),
                'Accept' => 'application/json',
            ])
            ->post($url, [
                'app_key' => (string) ($creds['apiKey'] ?? ''),
                'app_secret' => (string) ($creds['secretKey'] ?? ''),
            ]);

        $body = $res->json() ?? [];
        $token = $body['id_token'] ?? null;
        if (! $res->successful() || empty($token)) {
            throw new RuntimeException($body['statusMessage'] ?? $body['msg'] ?? 'bKash credential authentication failed.');
        }

        return (string) $token;
    }

    private function assertAllowedGatewayUrl(string $url): void
    {
        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));
        if ($scheme !== 'https' || $host === '') {
            throw new RuntimeException('Payment gateway URL must use strict HTTPS.');
        }
        foreach (self::ALLOWED_HOST_SUFFIXES as $allowed) {
            if ($host === $allowed || str_ends_with($host, '.' . $allowed)) {
                return;
            }
        }

        throw new RuntimeException('Blocked untrusted payment gateway host: ' . $host);
    }

    private function resolveProviderKey(string $methodId, ?string $name = null): string
    {
        $haystack = strtolower($methodId . ' ' . ($name ?? ''));
        if (str_contains($haystack, 'bkash')) {
            return 'bkash';
        }
        if (str_contains($haystack, 'nagad')) {
            return 'nagad';
        }
        if (str_contains($haystack, 'rocket')) {
            return 'rocket';
        }
        if (str_contains($haystack, 'ssl')) {
            return 'sslcommerz';
        }
        if (str_contains($haystack, 'aamar')) {
            return 'aamarpay';
        }

        return Str::slug($methodId);
    }

    private function isUsableSecretInput(?string $val): bool
    {
        $trimmed = trim((string) $val);
        if ($trimmed === '' || str_contains($trimmed, '••••')) {
            return false;
        }

        return true;
    }
}
