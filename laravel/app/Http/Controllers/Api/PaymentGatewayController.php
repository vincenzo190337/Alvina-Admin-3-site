<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\PaymentRefund;
use App\Services\AccountingService;
use App\Services\PaymentGatewayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use RuntimeException;

class PaymentGatewayController extends Controller
{
    public function __construct(
        private readonly PaymentGatewayService $gateways,
        private readonly AccountingService $accounting
    ) {
    }

    public function savePaymentMethods(Request $request): JsonResponse
    {
        $items = $request->input('paymentMethods');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'paymentMethods array is required.'], 422);
        }

        $actor = $request->user()?->name ?? 'Admin';
        $saved = $this->accounting->syncPaymentMethods($items, $actor);

        return response()->json(['ok' => true, 'paymentMethods' => $saved]);
    }

    public function saveGatewayConfig(Request $request): JsonResponse
    {
        $data = $request->validate([
            'methodId' => ['nullable', 'string', 'max:80'],
            'provider_key' => ['nullable', 'string', 'max:80'],
            'storeId' => ['nullable', 'string', 'max:200'],
            'apiKey' => ['nullable', 'string', 'max:300'],
            'secretKey' => ['nullable', 'string', 'max:300'],
            'sandboxMode' => ['nullable', 'boolean'],
            'credentials' => ['nullable', 'array'],
        ]);

        $methodId = (string) ($data['methodId'] ?? $data['provider_key'] ?? '');
        if ($methodId === '') {
            return response()->json(['ok' => false, 'error' => 'methodId is required.'], 422);
        }

        $creds = is_array($data['credentials'] ?? null) ? $data['credentials'] : [];
        $storeId = $data['storeId'] ?? $creds['storeId'] ?? null;
        $apiKey = $data['apiKey'] ?? $creds['apiKey'] ?? null;
        $secretKey = $data['secretKey'] ?? $creds['secretKey'] ?? null;
        $sandbox = $request->has('sandboxMode') ? $request->boolean('sandboxMode') : null;

        $result = $this->gateways->saveGatewayConfig(
            $methodId,
            $storeId !== null ? (string) $storeId : null,
            $apiKey !== null ? (string) $apiKey : null,
            $secretKey !== null ? (string) $secretKey : null,
            $sandbox,
            $request->user()?->name ?? 'Admin'
        );

        return response()->json($result);
    }

    public function testGateway(Request $request): JsonResponse
    {
        $data = $request->validate([
            'methodId' => ['nullable', 'string', 'max:80'],
            'provider_key' => ['nullable', 'string', 'max:80'],
        ]);

        $methodId = (string) ($data['methodId'] ?? $data['provider_key'] ?? '');
        if ($methodId === '') {
            return response()->json(['ok' => false, 'connected' => false, 'error' => 'methodId is required.'], 422);
        }

        $result = $this->gateways->testGateway($methodId, $request->user()?->name ?? 'Admin');

        return response()->json($result, $result['ok'] ? 200 : 422);
    }

    public function verifyBankTransfer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'orderId' => ['required', 'integer', 'exists:orders,id'],
            'decision' => ['required', 'string', Rule::in(['Verified', 'Rejected', 'Refunded', 'Awaiting Verification'])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $result = $this->gateways->verifyBankTransfer(
            (int) $data['orderId'],
            $data['decision'],
            $data['note'] ?? null,
            $request->user()?->name ?? 'Admin'
        );

        return response()->json($result);
    }

    public function refunds(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'refunds' => PaymentRefund::with('order')->latest()->take(200)->get(),
        ]);
    }

    public function initiateStorefrontGateway(Request $request): JsonResponse
    {
        $data = $request->validate([
            'orderId' => ['required', 'integer', 'exists:orders,id'],
            'provider' => ['required', 'string', 'max:60'],
        ]);

        $order = Order::findOrFail((int) $data['orderId']);
        $origin = $request->getSchemeAndHttpHost();

        try {
            $result = $this->gateways->initiateGatewayPayment($order, $data['provider'], $origin);

            return response()->json($result);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function handleStorefrontCallback(Request $request, string $provider): RedirectResponse|JsonResponse
    {
        try {
            $res = $this->gateways->handleGatewayCallback($provider, $request->all());
            $status = ($res['verified'] ?? false) || ($res['alreadyVerified'] ?? false) ? 'success' : 'failed';
            $orderId = $res['orderId'] ?? '';

            if ($request->expectsJson()) {
                return response()->json($res, $status === 'success' ? 200 : 422);
            }

            return redirect('/?payment_status=' . $status . '&order_id=' . urlencode((string) $orderId));
        } catch (RuntimeException $e) {
            if ($request->expectsJson()) {
                return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
            }

            return redirect('/?payment_status=error&reason=' . urlencode($e->getMessage()));
        }
    }

    public function handleStorefrontIpn(Request $request, string $provider): JsonResponse
    {
        try {
            $res = $this->gateways->handleGatewayCallback($provider, $request->all());

            return response()->json($res, ($res['ok'] ?? false) ? 200 : 422);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }
}
