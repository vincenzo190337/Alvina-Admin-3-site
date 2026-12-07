<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCart;
use App\Models\AffiliateCommission;
use App\Models\AffiliatePartner;
use App\Models\BeautyBooking;
use App\Models\Customer;
use App\Models\CustomerNote;
use App\Models\CustomerReview;
use App\Models\NewsletterSubscriber;
use App\Models\Order;
use App\Models\ParlourArtist;
use App\Models\ParlourPackage;
use App\Models\ParlourService;
use App\Models\ParlourSlot;
use App\Models\ReferralRecord;
use App\Models\ReferralReferrer;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use App\Models\Wishlist;
use App\Services\BeautyParlourSerializer;
use App\Services\CustomerCrmSerializer;
use App\Services\OrderWorkflowService;
use App\Services\OtpService;
use App\Services\PromotionLoyaltyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class StorefrontApiController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $orders,
        private readonly OtpService $otp,
        private readonly PromotionLoyaltyService $promo
    ) {
    }

    public function cartActivity(Request $request): JsonResponse
    {
        $sessionId = (string) ($request->input('sessionId') ?? $request->input('session_id') ?? '');
        if ($sessionId === '') {
            return response()->json(['ok' => false, 'error' => 'sessionId is required.'], 422);
        }

        $items = is_array($request->input('items')) ? $request->input('items') : [];
        $cartTotal = (float) ($request->input('cartTotal') ?? $request->input('subtotal') ?? 0);
        $activityType = (string) ($request->input('activityType') ?? 'Updated Cart');
        $cartStatus = (string) ($request->input('cartStatus') ?? ($activityType === 'Converted' ? 'Converted' : ($activityType === 'Cleared' ? 'Cleared' : 'Active')));
        $customerIdRaw = $request->input('customerId') ?? $request->input('customer_id');
        $relatedOrderId = $request->input('relatedOrderId');

        $cart = AbandonedCart::updateOrCreate(
            ['session_id' => substr($sessionId, 0, 80)],
            [
                'customer_id' => is_numeric($customerIdRaw) ? (int) $customerIdRaw : null,
                'customer_name' => $request->input('customerName') ?? $request->input('customer_name'),
                'customer_phone' => $request->input('customerPhone') ?? $request->input('customer_phone'),
                'items' => $items,
                'cart_total' => max(0.0, $cartTotal),
                'reminder_status' => $activityType === 'Converted' ? 'Converted' : ($activityType === 'Cleared' ? 'Ignored' : 'Pending'),
                'converted_order_id' => is_numeric($relatedOrderId) && \App\Models\Order::where('id', (int) $relatedOrderId)->exists()
                    ? (int) $relatedOrderId
                    : null,
                'meta' => [
                    'customerId' => $customerIdRaw,
                    'customerEmail' => $request->input('customerEmail'),
                    'customerAddress' => $request->input('customerAddress'),
                    'district' => $request->input('district'),
                    'area' => $request->input('area'),
                    'deliveryZone' => $request->input('deliveryZone') ?? 'dhaka',
                    'paymentMethod' => $request->input('paymentMethod'),
                    'note' => $request->input('note'),
                    'isCheckoutDraft' => (bool) $request->input('isCheckoutDraft', false),
                    'activityType' => $activityType,
                    'cartStatus' => $cartStatus,
                    'storeId' => $request->input('storeId'),
                    'lastActivityAt' => now()->toIso8601String(),
                ],
            ]
        );

        $serialized = \App\Services\OrderWorkflowSerializer::cartSessionToFrontend($cart);

        return response()->json(['ok' => true, 'session' => $serialized, 'cart' => $serialized]);
    }

    public function cartSessions(): JsonResponse
    {
        $sessions = AbandonedCart::latest()->take(100)->get()
            ->map(fn (AbandonedCart $c) => \App\Services\OrderWorkflowSerializer::cartSessionToFrontend($c))
            ->values();

        return response()->json([
            'ok' => true,
            'guestCartSessions' => $sessions,
            'sessions' => $sessions,
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $customerName = trim((string) ($request->input('customerName') ?? $request->input('customer_name') ?? ''));
        $rawPhone = trim((string) ($request->input('customerPhone') ?? $request->input('customer_phone') ?? ''));
        $address = trim((string) ($request->input('customerAddress') ?? $request->input('shipping_address') ?? ''));
        $rawItems = is_array($request->input('items')) ? $request->input('items') : [];

        if ($customerName === '' || $rawPhone === '' || $address === '' || count($rawItems) === 0) {
            return response()->json([
                'ok' => false,
                'error' => 'Customer name, phone number, shipping address, and at least one cart item are required.',
            ], 422);
        }

        $phone = $this->otp->normalizePhone($rawPhone);
        if (! preg_match('/^01[3-9]\d{8}$/', $phone)) {
            return response()->json([
                'ok' => false,
                'error' => 'Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).',
            ], 422);
        }

        $email = $request->input('customerEmail') ?? $request->input('customer_email');
        if ($this->orders->isBlocked($phone, $email ? (string) $email : null, $request->ip())) {
            return response()->json([
                'ok' => false,
                'error' => 'Order placement is restricted for this contact or IP address.',
            ], 403);
        }

        $zoneRaw = (string) ($request->input('deliveryZone') ?? $request->input('delivery_zone') ?? 'dhaka');
        $zone = match ($zoneRaw) {
            'sub_dhaka', 'Sub-Dhaka' => 'Sub-Dhaka',
            'outside', 'Outside Dhaka' => 'Outside Dhaka',
            default => 'Inside Dhaka',
        };

        $rawMethod = (string) ($request->input('paymentMethod') ?? $request->input('payment_method') ?? 'COD');
        $paymentMethod = match ($rawMethod) {
            'COD', 'Cash on Delivery' => 'Cash on Delivery',
            'Bank', 'Bank Transfer' => 'Bank Transfer',
            default => $rawMethod,
        };

        $trxId = $request->input('transactionId') ?? $request->input('trx_id') ?? ($request->input('bankTransferDetails.transferReference'));
        if (in_array($paymentMethod, ['bKash', 'Nagad', 'Rocket'], true) && empty($trxId)) {
            return response()->json(['ok' => false, 'error' => 'MFS Transaction ID (TrxID) is required for prepaid orders.'], 422);
        }

        $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
        $isMember = $authCustomer instanceof Customer;

        $normalizedItems = array_map(fn ($it) => [
            'product_id' => ! empty($it['erpProductId'] ?? $it['productId'] ?? $it['product_id'])
                ? (int) ($it['erpProductId'] ?? $it['productId'] ?? $it['product_id'])
                : null,
            'product_name' => (string) ($it['name'] ?? $it['product_name'] ?? 'ALVINA Item'),
            'sku' => $it['sku'] ?? null,
            'size' => $it['size'] ?? null,
            'image_url' => $it['image'] ?? $it['image_url'] ?? null,
            'quantity' => max(1, (int) ($it['quantity'] ?? $it['qty'] ?? 1)),
            'unit_price' => (float) ($it['price'] ?? $it['unit_price'] ?? 0),
        ], $rawItems);

        $bankDetails = is_array($request->input('bankTransferDetails')) ? $request->input('bankTransferDetails') : null;
        $paymentDetails = $paymentMethod === 'Cash on Delivery' ? null : [
            'provider' => $bankDetails['bankName'] ?? $paymentMethod,
            'customerPhone' => $request->input('paymentFromNumber'),
            'trxId' => $trxId,
            'senderAccountName' => $bankDetails['senderAccountName'] ?? null,
            'senderBankName' => $bankDetails['bankName'] ?? null,
            'receivingBankName' => $bankDetails['bankName'] ?? null,
            'paidAt' => now()->toIso8601String(),
            'verificationStatus' => $paymentMethod === 'Bank Transfer' ? 'Awaiting Verification' : null,
        ];

        try {
            $order = $this->orders->createOrder([
                'store_id' => is_numeric($request->input('storeId')) ? (int) $request->input('storeId') : null,
                'customer_name' => $customerName,
                'customer_phone' => $phone,
                'customer_email' => $email,
                'shipping_address' => $address,
                'delivery_zone' => $zone,
                'district' => $request->input('district'),
                'area' => $request->input('area'),
                'delivery_method' => $zone === 'Inside Dhaka' ? 'Home Delivery' : 'Courier',
                'source' => 'Website',
                'channel_type' => 'Website',
                'status' => 'Pending',
                'payment_method' => $paymentMethod,
                'trx_id' => $trxId,
                'advance_paid' => $paymentMethod === 'Cash on Delivery' ? 0.0 : (float) ($request->input('advancePaid') ?? 0),
                'coupon_code' => $request->input('couponCode') ?? $request->input('coupon_code'),
                'redeem_points' => $isMember ? (int) ($request->input('redeemPoints') ?? $request->input('redeem_points') ?? 0) : 0,
                'is_logged_in_member' => $isMember,
                'notes' => $request->input('note') ?? $request->input('notes'),
                'landing_page_id' => $request->input('landingPageId') ?? $request->input('landing_page_id'),
                'ab_variant' => $request->input('abVariant') ?? $request->input('ab_variant'),
                'utm_source' => $request->input('utmSource') ?? $request->input('utm_source'),
                'utm_campaign' => $request->input('utmCampaign') ?? $request->input('utm_campaign'),
                'created_by' => 'Website Storefront',
                'meta' => [
                    'email' => $email,
                    'referralCode' => $request->input('referralCode'),
                    'landingPageSlug' => $request->input('landingPageSlug'),
                    'paymentDetails' => $paymentDetails,
                    'paymentVerificationStatus' => $paymentMethod === 'Bank Transfer' ? 'Awaiting Verification' : null,
                    'paymentApprovalStatus' => $paymentMethod === 'Cash on Delivery' ? 'Approved' : 'On Hold',
                    'webStatus' => 'Processing',
                ],
                'items' => $normalizedItems,
            ], false);

            // Settle advance_paid for prepaid website orders to server-computed total
            if ($paymentMethod !== 'Cash on Delivery' && (float) $order->advance_paid === 0.0) {
                $order->update([
                    'advance_paid' => $order->total_amount,
                    'due_amount' => 0,
                    'payment_status' => 'Pending Verification',
                ]);
                \App\Models\Payment::create([
                    'payment_ref' => 'PAY-' . strtoupper(Str::random(8)),
                    'payable_type' => 'order',
                    'payable_id' => $order->id,
                    'customer_id' => $order->customer_id,
                    'method' => $paymentMethod,
                    'gateway_trx_id' => $trxId,
                    'sender_phone' => $request->input('paymentFromNumber'),
                    'idempotency_key' => 'ORD-PAY-' . $order->id . '-' . Str::uuid(),
                    'amount' => $order->total_amount,
                    'currency' => 'BDT',
                    'is_advance' => false,
                    'callback_verified' => false,
                    'raw_callback' => $paymentDetails,
                    'status' => 'Pending Verification',
                ]);
            }

            if ($refCode = strtoupper(trim((string) ($request->input('referralCode') ?? '')))) {
                $affPartner = AffiliatePartner::where('affiliate_code', $refCode)->where('status', 'Active')->first();
                if ($affPartner && $affPartner->phone !== $phone) {
                    $affConfig = SystemSetting::where('key', 'affiliate_config')->value('value') ?: CustomerCrmSerializer::defaultAffiliateConfig();
                    $minOrd = (float) ($affConfig['minOrderAmount'] ?? 0);
                    if ((float) $order->subtotal >= $minOrd) {
                        $rate = (float) ($affPartner->commission_rate ?: ($affConfig['commissionValue'] ?? 8));
                        $commAmt = ($affConfig['commissionType'] ?? 'percentage') === 'fixed'
                            ? round($rate, 2)
                            : round((float) $order->subtotal * ($rate / 100), 2);
                        AffiliateCommission::create([
                            'frontend_id' => 'acomm-' . strtolower(Str::random(10)),
                            'affiliate_partner_id' => $affPartner->id,
                            'affiliate_code' => $affPartner->affiliate_code,
                            'affiliate_customer_id' => (string) ($affPartner->customer_id ?? ''),
                            'affiliate_name' => $affPartner->name,
                            'affiliate_phone' => $affPartner->phone,
                            'order_id' => $order->id,
                            'order_number' => $order->order_number,
                            'order_amount' => (float) $order->total_amount,
                            'commission_amount' => $commAmt,
                            'status' => 'Pending',
                        ]);
                    }
                }

                $referrer = Customer::where('referral_code', $refCode)->first();
                if ($referrer && $referrer->id !== $order->customer_id && $referrer->phone !== $phone) {
                    $refCfg = SystemSetting::where('key', 'referral_campaign_config')->value('value') ?: CustomerCrmSerializer::defaultReferralConfig();
                    $pct = (float) ($refCfg['discountPercentage'] ?? 5);
                    $maxCap = (float) ($refCfg['maximumDiscountAmount'] ?? 1000);
                    $rewardAmt = min(round((float) $order->subtotal * ($pct / 100), 2), $maxCap > 0 ? $maxCap : 999999);
                    ReferralRecord::create([
                        'frontend_id' => 'ref-rwd-' . strtolower(Str::random(10)),
                        'referrer_customer_id' => $referrer->id,
                        'referred_customer_id' => $order->customer_id,
                        'order_id' => $order->id,
                        'referrer_name' => $referrer->name,
                        'referrer_phone' => $referrer->phone,
                        'referred_customer_name' => $customerName,
                        'referred_customer_phone' => $phone,
                        'referral_code' => $refCode,
                        'order_amount' => (float) $order->total_amount,
                        'commission_amount' => $rewardAmt,
                        'status' => 'Pending',
                    ]);
                    ReferralReferrer::where('referral_code', $refCode)->increment('pending_referrals');
                }
            }

            if ($sid = $request->input('sessionId')) {
                AbandonedCart::where('session_id', (string) $sid)->update([
                    'reminder_status' => 'Converted',
                    'converted_order_id' => $order->id,
                ]);
            }

            $serialized = \App\Services\OrderWorkflowSerializer::orderToFrontend($order->fresh(['items', 'statusHistories', 'shipment']));

            return response()->json([
                'ok' => true,
                'orderNumber' => $order->order_number,
                'order' => $serialized,
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function trackOrder(Request $request): JsonResponse
    {
        $orderNo = trim((string) ($request->input('orderNumber') ?? $request->input('order_number') ?? $request->query('orderNumber', $request->query('order_number', ''))));
        $phone = $this->otp->normalizePhone((string) ($request->input('phone') ?? $request->query('phone', '')));

        if ($orderNo === '' || $phone === '') {
            return response()->json(['ok' => false, 'error' => 'Order number and phone number are required.'], 422);
        }

        $cleanOrder = ltrim($orderNo, '#');
        $order = Order::with(['items', 'statusHistories', 'shipment'])
            ->where(function ($q) use ($cleanOrder): void {
                $q->where('order_number', $cleanOrder)->orWhere('invoice_no', $cleanOrder);
                if (is_numeric($cleanOrder)) {
                    $q->orWhere('id', (int) $cleanOrder);
                }
            })
            ->first();

        if (! $order || $this->otp->normalizePhone((string) $order->customer_phone) !== $phone) {
            return response()->json(['ok' => false, 'error' => 'No matching order found for that order number and phone.'], 404);
        }

        return response()->json([
            'ok' => true,
            'order' => \App\Services\OrderWorkflowSerializer::orderToFrontend($order),
        ]);
    }

    public function myOrders(Request $request): JsonResponse
    {
        $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
        if (! $authCustomer instanceof Customer) {
            return response()->json(['ok' => false, 'error' => 'Customer authentication required.'], 401);
        }

        $orders = Order::with(['items', 'statusHistories', 'shipment'])
            ->where(function ($q) use ($authCustomer): void {
                $q->where('customer_id', $authCustomer->id)
                    ->orWhere('customer_phone', $authCustomer->phone);
            })
            ->latest()
            ->take(50)
            ->get()
            ->map(fn (Order $o) => \App\Services\OrderWorkflowSerializer::orderToFrontend($o))
            ->values();

        $returns = \App\Models\ReturnRefund::where('customer_id', $authCustomer->id)
            ->orWhere('customer_phone', $authCustomer->phone)
            ->latest()
            ->take(30)
            ->get()
            ->map(fn (\App\Models\ReturnRefund $r) => \App\Services\OrderWorkflowSerializer::returnToFrontend($r))
            ->values();

        return response()->json([
            'ok' => true,
            'orders' => $orders,
            'returns' => $returns,
        ]);
    }

    public function sendCustomerOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'purpose' => ['nullable', 'in:register,login,reset,verify'],
        ]);

        try {
            $res = $this->otp->send(
                $data['phone'],
                (string) ($data['purpose'] ?? 'verify'),
                $request->ip()
            );

            return response()->json($res);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function verifyCustomerOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'code' => ['required', 'string', 'max:10'],
            'purpose' => ['nullable', 'in:register,login,reset,verify'],
        ]);

        try {
            $purpose = (string) ($data['purpose'] ?? 'verify');
            $this->otp->verify($data['phone'], $data['code'], $purpose);
            $phone = $this->otp->normalizePhone($data['phone']);
            $customer = Customer::where('phone', $phone)->first();

            if ($customer) {
                $customer->update(['phone_verified_at' => now()]);
                if ($purpose === 'login' && ! $customer->is_blacklisted) {
                    $customer->update(['last_login_at' => now(), 'last_activity_at' => now()]);
                    if ($request->hasSession()) {
                        \Illuminate\Support\Facades\Auth::guard('customer')->login($customer);
                        $request->session()->regenerate();
                    }
                    $token = $customer->createToken('storefront-customer', ['customer'])->plainTextToken;

                    return response()->json([
                        'ok' => true,
                        'verified' => true,
                        'customer' => CustomerCrmSerializer::registeredWebCustomerToFrontend($customer->fresh()),
                        'token' => $token,
                    ]);
                }
            }

            return response()->json(['ok' => true, 'verified' => true, 'phone' => $phone]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function customerMe(Request $request): JsonResponse
    {
        $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
        if (! $authCustomer instanceof Customer) {
            return response()->json(['ok' => false, 'error' => 'Unauthenticated.'], 401);
        }

        return response()->json([
            'ok' => true,
            'customer' => CustomerCrmSerializer::registeredWebCustomerToFrontend($authCustomer),
        ]);
    }

    public function customerLogout(Request $request): JsonResponse
    {
        $authCustomer = $request->user();
        if ($authCustomer instanceof Customer && $authCustomer->currentAccessToken()) {
            $authCustomer->currentAccessToken()->delete();
        }
        if ($request->hasSession()) {
            \Illuminate\Support\Facades\Auth::guard('customer')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['ok' => true]);
    }

    public function customerRegister(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:140'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:180'],
            'password' => ['required', 'string', 'min:8'],
            'address' => ['nullable', 'string', 'max:400'],
            'district' => ['nullable', 'string', 'max:100'],
            'area' => ['nullable', 'string', 'max:120'],
            'birthday' => ['nullable', 'string', 'max:30'],
            'weddingAnniversary' => ['nullable', 'string', 'max:30'],
            'storeId' => ['nullable', 'string', 'max:60'],
            'referralCode' => ['nullable', 'string', 'max:40'],
            'otp_code' => ['nullable', 'string', 'max:10'],
            'otpCode' => ['nullable', 'string', 'max:10'],
        ]);

        $phone = $this->otp->normalizePhone($data['phone']);
        if (! preg_match('/^01[3-9]\d{8}$/', $phone)) {
            return response()->json(['ok' => false, 'error' => 'Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).'], 422);
        }

        $secConfig = SystemSetting::where('key', 'order_security_settings')->value('value') ?? [];
        $webPayConfig = SystemSetting::where('key', 'website_payment_config')->value('value') ?? [];
        $requireOtp = (bool) ($secConfig['requireRegistrationOtp'] ?? $webPayConfig['otpVerificationEnabled'] ?? false);
        $otpCode = (string) ($data['otp_code'] ?? $data['otpCode'] ?? '');

        if ($requireOtp || $otpCode !== '') {
            if ($otpCode === '') {
                return response()->json(['ok' => false, 'error' => 'OTP verification code is required.'], 422);
            }
            try {
                $this->otp->verify($phone, $otpCode, 'register');
            } catch (RuntimeException $e) {
                return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
            }
        }

        $existing = Customer::where('phone', $phone)->first();
        if ($existing && ! empty($existing->password_hash)) {
            return response()->json(['ok' => false, 'error' => 'An account with this phone number already exists. Please sign in.'], 409);
        }

        $referredBy = null;
        if (! empty($data['referralCode'])) {
            $referrer = Customer::where('referral_code', strtoupper(trim($data['referralCode'])))->first();
            if ($referrer && $referrer->phone !== $phone) {
                $referredBy = $referrer->id;
            }
        }

        $customer = Customer::updateOrCreate(
            ['phone' => $phone],
            [
                'customer_code' => $existing?->customer_code ?: ('CUS-' . strtoupper(Str::random(6))),
                'name' => trim($data['name']),
                'email' => ! empty($data['email']) ? strtolower(trim($data['email'])) : $existing?->email,
                'address' => $data['address'] ?? $existing?->address ?? '',
                'district' => $data['district'] ?? $existing?->district,
                'area' => $data['area'] ?? $existing?->area,
                'birthday' => $data['birthday'] ?? $existing?->birthday,
                'wedding_anniversary' => $data['weddingAnniversary'] ?? $existing?->wedding_anniversary,
                'store_id_ref' => $data['storeId'] ?? $existing?->store_id_ref,
                'referred_by_customer_id' => $referredBy ?? $existing?->referred_by_customer_id,
                'password_hash' => Hash::make($data['password']),
                'phone_verified_at' => $otpCode !== '' ? now() : $existing?->phone_verified_at,
                'referral_code' => $existing?->referral_code ?: strtoupper(Str::random(8)),
                'is_registered' => true,
                'source' => 'Website',
                'status' => $existing?->status ?: 'New',
                'registered_at' => $existing?->registered_at ?? now(),
                'last_login_at' => now(),
                'last_activity_at' => now(),
            ]
        );

        if ($request->hasSession()) {
            \Illuminate\Support\Facades\Auth::guard('customer')->login($customer);
            $request->session()->regenerate();
        }

        $token = $customer->createToken('storefront-customer', ['customer'])->plainTextToken;

        return response()->json([
            'ok' => true,
            'customer' => CustomerCrmSerializer::registeredWebCustomerToFrontend($customer->fresh()),
            'token' => $token,
        ], 201);
    }

    public function customerLogin(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string'],
        ]);

        $phone = $this->otp->normalizePhone($data['phone']);
        $customer = Customer::where('phone', $phone)->first();

        if (! $customer || ! $customer->password_hash || ! Hash::check($data['password'], $customer->password_hash)) {
            return response()->json(['ok' => false, 'error' => 'Invalid phone or password.'], 401);
        }

        if ($customer->is_blacklisted) {
            return response()->json(['ok' => false, 'error' => 'Account restricted.'], 403);
        }

        $customer->update([
            'is_registered' => true,
            'last_login_at' => now(),
            'last_activity_at' => now(),
        ]);

        if ($request->hasSession()) {
            \Illuminate\Support\Facades\Auth::guard('customer')->login($customer);
            $request->session()->regenerate();
        }

        $token = $customer->createToken('storefront-customer', ['customer'])->plainTextToken;

        return response()->json([
            'ok' => true,
            'customer' => CustomerCrmSerializer::registeredWebCustomerToFrontend($customer->fresh()),
            'token' => $token,
        ]);
    }

    public function customerProfile(Request $request): JsonResponse
    {
        $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
        if (! $authCustomer instanceof Customer) {
            return response()->json(['ok' => false, 'error' => 'Customer authentication required.'], 401);
        }

        $data = $request->validate([
            'customer_id' => ['nullable', 'integer'],
            'customerId' => ['nullable'],
            'name' => ['nullable', 'string', 'max:140'],
            'email' => ['nullable', 'email', 'max:180'],
            'address' => ['nullable', 'string', 'max:400'],
            'district' => ['nullable', 'string', 'max:100'],
            'area' => ['nullable', 'string', 'max:120'],
            'avatarUrl' => ['nullable', 'string', 'max:1000'],
            'birthday' => ['nullable', 'string', 'max:30'],
            'weddingAnniversary' => ['nullable', 'string', 'max:30'],
            'savedAddresses' => ['nullable', 'array'],
            'wishlistProductIds' => ['nullable', 'array'],
            'recentlyViewedProductIds' => ['nullable', 'array'],
            'notificationPreferences' => ['nullable', 'array'],
        ]);

        $requestedId = $data['customer_id'] ?? $data['customerId'] ?? null;
        if ($requestedId !== null && (string) $requestedId !== (string) $authCustomer->id) {
            return response()->json(['ok' => false, 'error' => 'Forbidden profile modification attempt.'], 403);
        }

        $updates = ['last_activity_at' => now()];
        if (! empty($data['name'])) {
            $updates['name'] = trim($data['name']);
        }
        if (array_key_exists('email', $data)) {
            $updates['email'] = $data['email'] ? strtolower(trim($data['email'])) : null;
        }
        if (array_key_exists('address', $data)) {
            $updates['address'] = (string) ($data['address'] ?? '');
        }
        if (array_key_exists('district', $data)) {
            $updates['district'] = $data['district'];
        }
        if (array_key_exists('area', $data)) {
            $updates['area'] = $data['area'];
        }
        if (array_key_exists('avatarUrl', $data)) {
            $updates['avatar_url'] = $data['avatarUrl'];
        }
        if (array_key_exists('birthday', $data)) {
            $updates['birthday'] = $data['birthday'];
        }
        if (array_key_exists('weddingAnniversary', $data)) {
            $updates['wedding_anniversary'] = $data['weddingAnniversary'];
        }
        if (array_key_exists('savedAddresses', $data)) {
            $updates['saved_addresses'] = $data['savedAddresses'];
        }
        if (array_key_exists('wishlistProductIds', $data)) {
            $pids = array_values(array_unique(array_map('intval', $data['wishlistProductIds'] ?? [])));
            $updates['wishlist_product_ids'] = $pids;
            Wishlist::where('customer_id', $authCustomer->id)->whereNotIn('product_id', $pids)->delete();
            foreach ($pids as $pid) {
                if (\App\Models\Product::where('id', $pid)->exists()) {
                    Wishlist::firstOrCreate(['customer_id' => $authCustomer->id, 'product_id' => $pid]);
                }
            }
        }
        if (array_key_exists('recentlyViewedProductIds', $data)) {
            $updates['recently_viewed_product_ids'] = array_values(array_map('intval', $data['recentlyViewedProductIds'] ?? []));
        }
        if (array_key_exists('notificationPreferences', $data)) {
            $updates['notification_preferences'] = $data['notificationPreferences'];
        }

        $authCustomer->update($updates);

        return response()->json([
            'ok' => true,
            'customer' => CustomerCrmSerializer::registeredWebCustomerToFrontend($authCustomer->fresh()),
        ]);
    }

    public function customerChangePassword(Request $request): JsonResponse
    {
        $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
        if (! $authCustomer instanceof Customer) {
            return response()->json(['ok' => false, 'error' => 'Customer authentication required.'], 401);
        }

        $data = $request->validate([
            'customer_id' => ['nullable'],
            'customerId' => ['nullable'],
            'current_password' => ['nullable', 'string'],
            'currentPassword' => ['nullable', 'string'],
            'new_password' => ['nullable', 'string', 'min:8'],
            'newPassword' => ['nullable', 'string', 'min:8'],
        ]);

        $requestedId = $data['customer_id'] ?? $data['customerId'] ?? null;
        if ($requestedId !== null && (string) $requestedId !== (string) $authCustomer->id) {
            return response()->json(['ok' => false, 'error' => 'Forbidden password modification attempt.'], 403);
        }

        $currentPassword = (string) ($data['current_password'] ?? $data['currentPassword'] ?? '');
        $newPassword = (string) ($data['new_password'] ?? $data['newPassword'] ?? '');
        if ($currentPassword === '' || strlen($newPassword) < 8) {
            return response()->json(['ok' => false, 'error' => 'Current password and an 8+ character new password are required.'], 422);
        }

        if (! Hash::check($currentPassword, (string) $authCustomer->password_hash)) {
            return response()->json(['ok' => false, 'error' => 'Incorrect current password.'], 422);
        }

        $authCustomer->update(['password_hash' => Hash::make($newPassword)]);

        return response()->json(['ok' => true]);
    }

    public function customerForgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'otp_code' => ['nullable', 'string', 'max:10'],
            'otpCode' => ['nullable', 'string', 'max:10'],
            'new_password' => ['nullable', 'string', 'min:8'],
            'newPassword' => ['nullable', 'string', 'min:8'],
        ]);

        $otpCode = trim((string) ($data['otp_code'] ?? $data['otpCode'] ?? ''));
        $newPassword = (string) ($data['new_password'] ?? $data['newPassword'] ?? '');
        if ($otpCode === '' || strlen($newPassword) < 8) {
            return response()->json(['ok' => false, 'error' => 'OTP code and an 8+ character new password are required.'], 422);
        }

        $phone = $this->otp->normalizePhone($data['phone']);
        try {
            $this->otp->verify($phone, $otpCode, 'reset');
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }

        $customer = Customer::where('phone', $phone)->first();
        if (! $customer) {
            return response()->json(['ok' => false, 'error' => 'No account found with this mobile number.'], 404);
        }

        $customer->update(['password_hash' => Hash::make($newPassword)]);
        $customer->tokens()->delete();

        return response()->json(['ok' => true]);
    }

    public function validateCoupon(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:60'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'division' => ['nullable', 'string'],
            'customerPhone' => ['nullable', 'string', 'max:30'],
            'productIds' => ['nullable', 'array'],
            'categories' => ['nullable', 'array'],
            'isMember' => ['nullable', 'boolean'],
        ]);

        try {
            $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
            $res = $this->orders->evaluateCoupon(
                $data['code'],
                (float) $data['subtotal'],
                (string) ($data['division'] ?? 'All'),
                [
                    'customer_phone' => $data['customerPhone'] ?? ($authCustomer instanceof Customer ? $authCustomer->phone : ''),
                    'is_logged_in_member' => (bool) ($data['isMember'] ?? ($authCustomer instanceof Customer)),
                    'product_ids' => $data['productIds'] ?? [],
                    'categories' => $data['categories'] ?? [],
                ]
            );
            $coupon = $res['coupon'];

            return response()->json([
                'ok' => true,
                'code' => $coupon->code,
                'discountAmount' => $res['discount_amount'],
                'freeDelivery' => $res['free_delivery'],
                'type' => $coupon->discount_type,
                'value' => (float) $coupon->discount_value,
                'discount_amount' => $res['discount_amount'],
                'free_delivery' => $res['free_delivery'],
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function searchLog(Request $request): JsonResponse
    {
        $data = $request->validate([
            'query' => ['required', 'string', 'max:120'],
            'results' => ['nullable', 'integer', 'min:0'],
        ]);

        $setting = SystemSetting::firstOrNew(['key' => 'website_search_logs']);
        $setting->section = 'website';
        $items = is_array($setting->value['items'] ?? null) ? $setting->value['items'] : [];
        array_unshift($items, ['query' => $data['query'], 'results' => (int) ($data['results'] ?? 0), 'at' => now()->toIso8601String()]);
        $setting->value = ['items' => array_slice($items, 0, 200)];
        $setting->save();

        return response()->json(['ok' => true]);
    }

    public function submitReview(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['nullable', 'integer', 'exists:products,id'],
            'productId' => ['nullable', 'integer', 'exists:products,id'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customerName' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:40'],
            'customerPhone' => ['nullable', 'string', 'max:40'],
            'customerId' => ['nullable', 'string', 'max:80'],
            'title' => ['nullable', 'string', 'max:200'],
            'division' => ['nullable', 'string', 'max:60'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'max:1500'],
        ]);

        $review = CustomerReview::create([
            'frontend_id' => 'rev-' . strtolower(Str::random(10)),
            'product_id' => $data['product_id'] ?? $data['productId'] ?? null,
            'customer_id' => is_numeric($data['customerId'] ?? null) ? (int) $data['customerId'] : null,
            'customer_name' => trim((string) ($data['customer_name'] ?? $data['customerName'] ?? 'Customer')),
            'customer_phone' => $data['customer_phone'] ?? $data['customerPhone'] ?? null,
            'division' => $data['division'] ?? 'Dress',
            'review_source' => 'ecommerce_product',
            'rating' => (int) $data['rating'],
            'title' => $data['title'] ?? null,
            'comment' => trim((string) $data['comment']),
            'status' => 'Pending',
            'review_date' => now()->toDateString(),
        ]);

        return response()->json([
            'ok' => true,
            'review' => BeautyParlourSerializer::reviewToFrontend($review->load(['product', 'parlourService'])),
        ], 201);
    }

    public function customerNote(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'integer', 'exists:customers,id'],
            'customerName' => ['nullable', 'string', 'max:140'],
            'phone' => ['nullable', 'string', 'max:30'],
            'source' => ['nullable', 'string', 'max:60'],
            'orderNumber' => ['nullable', 'string', 'max:80'],
            'tags' => ['nullable', 'array'],
            'note' => ['required', 'string', 'max:1500'],
        ]);

        try {
            $note = $this->promo->upsertNote([
                'id' => 'note-' . strtolower(Str::random(10)),
                'customerId' => $data['customer_id'] ?? null,
                'customerName' => $data['customerName'] ?? 'Customer',
                'phone' => $data['phone'] ?? '',
                'source' => $data['source'] ?? 'Website',
                'noteType' => 'Support',
                'orderNumber' => $data['orderNumber'] ?? null,
                'tags' => $data['tags'] ?? [],
                'note' => $data['note'],
                'createdBy' => $data['customerName'] ?? 'Storefront',
            ], $data['customerName'] ?? 'Storefront');

            return response()->json([
                'ok' => true,
                'note' => CustomerCrmSerializer::noteToFrontend($note),
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function supportMessage(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['nullable', 'string', 'max:30'],
            'subject' => ['nullable', 'string', 'max:180'],
            'message' => ['required', 'string', 'max:1500'],
        ]);

        $ticket = SupportTicket::create([
            'ticket_no' => 'TKT-' . strtoupper(Str::random(7)),
            'customer_phone' => $data['phone'] ?? null,
            'channel' => 'Web',
            'subject' => $data['subject'] ?? 'Website Support Message',
            'messages' => [['sender' => 'Customer', 'text' => $data['message'], 'sent_at' => now()->toIso8601String()]],
            'status' => 'Open',
        ]);

        return response()->json(['ok' => true, 'ticket' => $ticket], 201);
    }

    public function affiliateJoin(Request $request): JsonResponse
    {
        $authCustomer = $request->user() ?? \Illuminate\Support\Facades\Auth::guard('customer')->user();
        $customerId = $request->input('customerId') ?? $request->input('customer_id');

        $customer = null;
        if ($authCustomer instanceof Customer) {
            $customer = $authCustomer;
        } elseif ($customerId && is_numeric($customerId)) {
            $customer = Customer::find((int) $customerId);
        }

        $phone = CustomerCrmSerializer::normalizePhone((string) ($request->input('phone') ?? $customer?->phone ?? ''));
        $name = trim((string) ($request->input('name') ?? $customer?->name ?? ''));
        if ($phone === '' || $name === '') {
            return response()->json(['ok' => false, 'error' => 'Valid customer account or name and phone required.'], 422);
        }

        $affConfig = SystemSetting::where('key', 'affiliate_config')->value('value') ?: CustomerCrmSerializer::defaultAffiliateConfig();
        $partner = $this->promo->upsertAffiliate([
            'name' => $name,
            'phone' => $phone,
            'affiliateCode' => $customer?->referral_code ?: ('ALV' . strtoupper(Str::random(5))),
            'commissionRate' => (float) ($affConfig['commissionValue'] ?? 8),
            'status' => 'Active',
        ]);

        return response()->json([
            'ok' => true,
            'referral_code' => $partner->affiliate_code,
            'affiliate' => CustomerCrmSerializer::affiliateToFrontend($partner),
        ]);
    }

    public function newsletterSubscribe(Request $request): JsonResponse
    {
        $rawContact = trim((string) ($request->input('email') ?? $request->input('contact') ?? ''));
        if ($rawContact === '' || strlen($rawContact) > 180) {
            return response()->json(['ok' => false, 'error' => 'Valid email address or contact is required.'], 422);
        }

        $sub = NewsletterSubscriber::updateOrCreate(
            ['email' => strtolower($rawContact)],
            [
                'frontend_id' => NewsletterSubscriber::where('email', strtolower($rawContact))->value('frontend_id') ?: ('sub-' . strtolower(Str::random(8))),
                'store_id' => $request->input('storeId'),
                'name' => $request->input('name'),
                'source' => (string) ($request->input('source') === 'landing' ? 'landing' : 'website'),
                'slug' => $request->input('slug'),
                'status' => 'Subscribed',
                'subscribed_at' => now(),
            ]
        );

        return response()->json([
            'ok' => true,
            'subscriber' => CustomerCrmSerializer::newsletterToFrontend($sub),
        ]);
    }

    public function newsletterUnsubscribe(Request $request): JsonResponse
    {
        $id = $request->input('id');
        $email = $request->input('email');

        if ($id) {
            NewsletterSubscriber::where('frontend_id', (string) $id)
                ->when(is_numeric($id), fn ($q) => $q->orWhere('id', (int) $id))
                ->delete();
        } elseif ($email) {
            NewsletterSubscriber::where('email', strtolower(trim((string) $email)))->delete();
        } else {
            return response()->json(['ok' => false, 'error' => 'Subscriber id or email is required.'], 422);
        }

        return response()->json(['ok' => true]);
    }

    public function submitReturn(Request $request): JsonResponse
    {
        $orderNo = trim((string) ($request->input('orderNumber') ?? $request->input('order_number') ?? $request->input('orderId') ?? ''));
        $rawPhone = (string) ($request->input('phone') ?? '');
        $phone = $this->otp->normalizePhone($rawPhone);
        $reason = trim((string) ($request->input('reason') ?? 'Customer return request'));

        if ($orderNo === '' || $phone === '') {
            return response()->json(['ok' => false, 'error' => 'Order number and phone number are required.'], 422);
        }

        $cleanOrderNo = ltrim($orderNo, '#');
        $order = Order::with('items')
            ->where(function ($q) use ($cleanOrderNo): void {
                $q->where('order_number', $cleanOrderNo)
                    ->orWhere('invoice_no', $cleanOrderNo);
                if (is_numeric($cleanOrderNo)) {
                    $q->orWhere('id', (int) $cleanOrderNo);
                }
            })
            ->first();

        if (! $order || $this->otp->normalizePhone((string) $order->customer_phone) !== $phone) {
            return response()->json(['ok' => false, 'error' => 'No matching order found for that order number and phone number.'], 404);
        }

        $itemsInput = is_array($request->input('items')) ? $request->input('items') : [];
        $normalizedItems = [];
        $computedRefund = 0.0;

        foreach ($itemsInput as $idx => $it) {
            $qty = max(1, (int) ($it['returnQty'] ?? $it['qty'] ?? $it['quantity'] ?? 1));
            $unitPrice = max(0.0, (float) ($it['unitPrice'] ?? $it['price'] ?? 0));
            $sub = round($unitPrice * $qty, 2);
            $computedRefund += $sub;
            $normalizedItems[] = [
                'itemId' => (string) ($it['itemId'] ?? ($order->id . '-' . ($idx + 1))),
                'productId' => ! empty($it['productId']) ? (int) $it['productId'] : null,
                'productCode' => (string) ($it['productCode'] ?? $it['sku'] ?? 'N/A'),
                'productName' => (string) ($it['productName'] ?? $it['name'] ?? 'Returned Product'),
                'category' => (string) ($it['category'] ?? $it['division'] ?? $order->division ?? 'Dress'),
                'division' => (string) ($it['division'] ?? $order->division ?? 'Dress'),
                'size' => $it['size'] ?? null,
                'orderedQty' => max(1, (int) ($it['orderedQty'] ?? $qty)),
                'returnQty' => $qty,
                'unitPrice' => $unitPrice,
                'refundSubtotal' => $sub,
                'condition' => 'Restock',
                'stockProcessed' => false,
            ];
        }

        if (count($normalizedItems) === 0 && $order->items->isNotEmpty()) {
            foreach ($order->items as $idx => $ordItem) {
                $qty = max(1, (int) $ordItem->quantity);
                $sub = round((float) $ordItem->unit_price * $qty, 2);
                $computedRefund += $sub;
                $normalizedItems[] = [
                    'itemId' => $order->id . '-' . ($idx + 1),
                    'productId' => $ordItem->product_id,
                    'productCode' => $ordItem->sku ?: 'N/A',
                    'productName' => $ordItem->product_name,
                    'category' => $order->division ?: 'Dress',
                    'division' => $order->division ?: 'Dress',
                    'size' => $ordItem->size,
                    'orderedQty' => $qty,
                    'returnQty' => $qty,
                    'unitPrice' => (float) $ordItem->unit_price,
                    'refundSubtotal' => $sub,
                    'condition' => 'Restock',
                    'stockProcessed' => false,
                ];
            }
        }

        $refundAmount = $request->filled('refundAmount')
            ? max(0.0, (float) $request->input('refundAmount'))
            : ($computedRefund > 0 ? $computedRefund : (float) $order->total_amount);

        $firstItem = $normalizedItems[0] ?? null;
        $totalReturnQty = array_sum(array_map(fn ($i) => (int) ($i['returnQty'] ?? 1), $normalizedItems)) ?: 1;
        $allParlour = count($normalizedItems) > 0 && count(array_filter($normalizedItems, fn ($i) => ($i['division'] ?? '') !== 'Beauty Parlour')) === 0;

        $returnRecord = \App\Models\ReturnRefund::create([
            'return_ref_id' => 'RET-' . strtoupper(Str::random(7)),
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'customer_id' => $order->customer_id,
            'customer_name' => trim((string) ($request->input('customerName') ?? $order->customer_name)),
            'customer_phone' => $phone,
            'product_name' => count($normalizedItems) > 1
                ? (($firstItem['productName'] ?? 'Product') . ' (+' . (count($normalizedItems) - 1) . ' more)')
                : ($firstItem['productName'] ?? 'Order Return #' . $order->order_number),
            'product_code' => $firstItem['productCode'] ?? null,
            'quantity' => $totalReturnQty,
            'division' => (string) ($firstItem['division'] ?? $order->division ?? 'Dress'),
            'items' => $normalizedItems,
            'refund_amount' => $refundAmount,
            'refund_method' => (string) ($request->input('refundMethod') ?? 'bKash'),
            'reason' => $reason,
            'status' => 'Pending',
            'workflow_status' => 'Requested',
            'parcel_status' => $allParlour ? 'Not Applicable' : 'Awaiting Pickup',
            'product_condition' => 'Restock',
            'inventory_processed' => false,
            'source' => 'Website',
        ]);

        if (! in_array($order->status, ['Returned', 'Pending Return'], true)) {
            $this->orders->transitionStatus($order, 'Pending Return', 'Customer', $reason);
        }

        return response()->json([
            'ok' => true,
            'order_number' => $order->order_number,
            'returnRecord' => \App\Services\OrderWorkflowSerializer::returnToFrontend($returnRecord),
        ], 201);
    }

    public function parlourBootstrap(): JsonResponse
    {
        return app(BeautyParlourController::class)->storefrontBootstrap();
    }

    public function parlourSlots(Request $request): JsonResponse
    {
        return app(BeautyParlourController::class)->slots($request);
    }

    public function myParlourBookings(Request $request): JsonResponse
    {
        return app(BeautyParlourController::class)->myBookings($request);
    }

    public function rescheduleBooking(Request $request, string $booking): JsonResponse
    {
        return app(BeautyParlourController::class)->customerReschedule($request, $booking);
    }

    public function cancelBooking(Request $request, string $booking): JsonResponse
    {
        return app(BeautyParlourController::class)->customerCancel($request, $booking);
    }

    public function parlourReview(Request $request): JsonResponse
    {
        return app(BeautyParlourController::class)->storePublicReview($request);
    }

    public function aiSupportChat(Request $request): JsonResponse
    {
        $data = $request->validate(['message' => ['required', 'string', 'max:1000']]);
        $msg = strtolower($data['message']);

        $reply = 'ALVINA Women\'s Collection-এ স্বাগতম! অর্ডার, ডেলিভারি (ঢাকা ৳80, সাব-ঢাকা ৳100, সারাদেশ ৳150) অথবা বিউটি পার্লার বুকিং জানতে মেসেজ করুন বা কল করুন: 01956591199।';
        if (str_contains($msg, 'parlour') || str_contains($msg, 'booking') || str_contains($msg, 'bridal')) {
            $reply = 'ALVINA Beauty Parlour বুকিংয়ের জন্য /beauty-parlour পেজ থেকে স্লট বেছে নিন। ঠিকানা: Mohammadpur, Adabor, Dhaka-1207।';
        } elseif (str_contains($msg, 'track') || str_contains($msg, 'order')) {
            $reply = 'আপনার অর্ডার ট্র্যাক করতে /track-order পেজে অর্ডার নম্বর ও মোবাইল নম্বর দিন। প্রসেসিং সময় সাধারণত ৬-৭ দিন।';
        }

        return response()->json(['ok' => true, 'reply' => $reply]);
    }
}
