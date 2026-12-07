<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Services\FeatureFlagService;
use App\Services\OrderWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use RuntimeException;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $orders,
        private readonly FeatureFlagService $features
    ) {
    }

    public function cart(Request $request)
    {
        $cart = $request->session()->get('alvina_cart', []);

        return view('storefront.cart', [
            'cart' => $cart,
            'deliveryZones' => OrderWorkflowService::DELIVERY_ZONES,
            'features' => $this->features->all(),
        ]);
    }

    public function addToCart(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:50'],
            'size' => ['nullable', 'string', 'max:40'],
        ]);

        $product = Product::findOrFail($data['product_id']);
        $qty = (int) ($data['quantity'] ?? 1);
        $size = (string) ($data['size'] ?? '');
        $key = $product->id . '_' . $size;

        $cart = $request->session()->get('alvina_cart', []);
        if (isset($cart[$key])) {
            $cart[$key]['quantity'] += $qty;
        } else {
            $cart[$key] = [
                'product_id' => $product->id,
                'name' => $product->name,
                'division' => $product->division,
                'size' => $size,
                'unit_price' => (float) ($product->discount_price ?: $product->selling_price),
                'quantity' => $qty,
                'image' => is_array($product->images) && count($product->images) > 0 ? $product->images[0] : null,
            ];
        }

        $request->session()->put('alvina_cart', $cart);

        return back()->with('success', "{$product->name} added to bag.");
    }

    public function updateCart(Request $request, string $key)
    {
        $data = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:50'],
        ]);

        $cart = $request->session()->get('alvina_cart', []);
        if (isset($cart[$key])) {
            $cart[$key]['quantity'] = (int) $data['quantity'];
            $request->session()->put('alvina_cart', $cart);
        }

        return back()->with('success', 'Bag quantity updated.');
    }

    public function removeFromCart(Request $request, string $key)
    {
        $cart = $request->session()->get('alvina_cart', []);
        unset($cart[$key]);
        $request->session()->put('alvina_cart', $cart);

        return back();
    }

    public function clearCart(Request $request)
    {
        $request->session()->forget('alvina_cart');

        return back()->with('success', 'Shopping bag cleared.');
    }

    public function checkout(Request $request)
    {
        return view('storefront.checkout', [
            'cart' => $request->session()->get('alvina_cart', []),
            'deliveryZones' => OrderWorkflowService::DELIVERY_ZONES,
            'features' => $this->features->all(),
        ]);
    }

    public function validateCoupon(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:60'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'division' => ['nullable', 'string'],
        ]);

        try {
            $res = $this->orders->evaluateCoupon($data['code'], (float) $data['subtotal'], (string) ($data['division'] ?? 'All'));

            return response()->json([
                'ok' => true,
                'discount_amount' => $res['discount_amount'],
                'free_delivery' => $res['free_delivery'],
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function placeOrder(StoreOrderRequest $request)
    {
        $payload = $request->validated();
        $payload['source'] = 'Website';
        $payload['channel_type'] = ! empty($payload['landing_page_id']) ? 'Landing' : 'Website';

        try {
            $order = $this->orders->createOrder($payload);
        } catch (RuntimeException $e) {
            return back()->withErrors(['checkout' => $e->getMessage()])->withInput();
        }

        $idempotency = 'PAY-' . $order->order_number . '-' . strtoupper(Str::random(6));
        Payment::create([
            'payment_ref' => 'REF-' . strtoupper(Str::random(10)),
            'payable_type' => 'order',
            'payable_id' => $order->id,
            'customer_id' => $order->customer_id,
            'method' => $order->payment_method,
            'gateway_trx_id' => $order->trx_id,
            'idempotency_key' => $idempotency,
            'amount' => $order->advance_paid > 0 ? $order->advance_paid : $order->total_amount,
            'currency' => 'BDT',
            'is_advance' => $order->advance_paid > 0 && $order->advance_paid < $order->total_amount,
            'status' => 'Pending',
        ]);

        $request->session()->forget('alvina_cart');

        return redirect()->route('storefront.track', [
            'order_number' => $order->order_number,
            'phone' => $order->customer_phone,
        ])->with('success', "Order {$order->order_number} confirmed.");
    }

    public function requestReturn(Request $request)
    {
        $data = $request->validate([
            'order_number' => ['required', 'string', 'max:60'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $customer = Auth::guard('customer')->user();
        $order = Order::where('order_number', trim($data['order_number']))
            ->where('customer_id', $customer->id)
            ->firstOrFail();

        $this->orders->transitionStatus($order, 'Pending Return', $customer->name, $data['reason']);

        return back()->with('success', "Return request submitted for order {$order->order_number}.");
    }

    public function gatewayCallback(Request $request, string $gateway): JsonResponse
    {
        $data = $request->validate([
            'order_number' => ['required', 'string', 'max:80'],
            'trx_id' => ['required', 'string', 'max:120'],
            'amount' => ['required', 'numeric', 'min:0'],
            'signature' => ['required', 'string', 'max:256'],
        ]);

        $secret = (string) (config("services.{$gateway}.store_password")
            ?: config("services.{$gateway}.app_secret")
            ?: config("services.{$gateway}.private_key")
            ?: '');

        if ($secret === '') {
            return response()->json(['ok' => false, 'error' => 'Payment gateway secret is not configured.'], 422);
        }

        $expectedSig = hash_hmac('sha256', "{$data['order_number']}|{$data['trx_id']}|{$data['amount']}", $secret);
        if (! hash_equals($expectedSig, $data['signature'])) {
            return response()->json(['ok' => false, 'error' => 'Invalid gateway callback signature.'], 403);
        }

        $order = Order::where('order_number', $data['order_number'])->firstOrFail();

        Payment::where('payable_type', 'order')
            ->where('payable_id', $order->id)
            ->update([
                'gateway_trx_id' => $data['trx_id'],
                'callback_verified' => true,
                'raw_callback' => $request->except(['signature']),
                'status' => 'Verified',
                'paid_at' => now(),
            ]);

        $order->update([
            'trx_id' => $data['trx_id'],
            'verified_payment' => true,
            'payment_status' => ((float) $data['amount'] >= (float) $order->total_amount) ? 'Paid' : 'Partial',
            'advance_paid' => (float) $data['amount'],
            'due_amount' => max(0, (float) $order->total_amount - (float) $data['amount']),
        ]);

        return response()->json(['ok' => true, 'gateway' => $gateway, 'order_number' => $order->order_number]);
    }
}
