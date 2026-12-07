<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerAuthRequest;
use App\Http\Requests\OtpVerifyRequest;
use App\Models\Customer;
use App\Models\Order;
use App\Services\FeatureFlagService;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class CustomerAuthController extends Controller
{
    public function __construct(
        private readonly OtpService $otp,
        private readonly FeatureFlagService $features
    ) {
    }

    public function showLogin()
    {
        return view('storefront.auth.login');
    }

    public function showRegister()
    {
        return view('storefront.auth.register');
    }

    public function showForgotPassword()
    {
        return view('storefront.auth.forgot-password');
    }

    public function resetPasswordWithOtp(Request $request)
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'otp_code' => ['required', 'string', 'max:10'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $phone = $this->otp->normalizePhone($data['phone']);
        try {
            $this->otp->verify($phone, $data['otp_code'], 'reset');
        } catch (RuntimeException $e) {
            return back()->withErrors(['otp_code' => $e->getMessage()])->withInput();
        }

        $customer = Customer::where('phone', $phone)->firstOrFail();
        $customer->update(['password_hash' => Hash::make($data['password'])]);

        return redirect()->route('customer.login')->with('success', 'Password reset successful. Please sign in.');
    }

    public function sendOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'purpose' => ['nullable', 'string', 'in:register,login,reset,verify'],
        ]);

        try {
            $result = $this->otp->send($data['phone'], $data['purpose'] ?? 'register', $request->ip());

            return response()->json($result);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 429);
        }
    }

    public function verifyOtp(OtpVerifyRequest $request): JsonResponse
    {
        $data = $request->validated();

        try {
            $this->otp->verify($data['phone'], $data['code'], $data['purpose'] ?? 'verify');

            return response()->json(['ok' => true]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function register(CustomerAuthRequest $request)
    {
        $data = $request->validated();
        $phone = $this->otp->normalizePhone($data['phone']);

        if (empty($data['name']) || empty($data['otp_code'])) {
            return back()->withErrors(['otp_code' => 'Name and 6-digit OTP code are required.'])->withInput();
        }

        $existing = Customer::where('phone', $phone)->first();
        if ($existing && ! empty($existing->password_hash)) {
            return back()->withErrors(['phone' => 'An account with this phone number already exists. Please sign in.'])->withInput();
        }

        try {
            $this->otp->verify($phone, (string) $data['otp_code'], 'register');
        } catch (RuntimeException $e) {
            return back()->withErrors(['otp_code' => $e->getMessage()])->withInput();
        }

        $referrer = null;
        if (! empty($data['referral_code'])) {
            $referrer = Customer::where('referral_code', trim((string) $data['referral_code']))->first();
        }

        $customer = Customer::updateOrCreate(
            ['phone' => $phone],
            [
                'customer_code' => $existing?->customer_code ?: ('CUS-' . strtoupper(Str::random(6))),
                'name' => $data['name'],
                'email' => $data['email'] ?? $existing?->email,
                'password_hash' => Hash::make($data['password']),
                'phone_verified_at' => now(),
                'referral_code' => $existing?->referral_code ?: strtoupper(Str::random(8)),
                'referred_by_customer_id' => $existing?->referred_by_customer_id ?? $referrer?->id,
            ]
        );

        Auth::guard('customer')->login($customer);
        $request->session()->regenerate();

        return redirect()->route('customer.account')->with('success', 'Account verified and signed in.');
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string'],
        ]);

        $phone = $this->otp->normalizePhone($data['phone']);
        $throttleKey = 'customer-login:' . $phone . '|' . $request->ip();

        if (\Illuminate\Support\Facades\RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = \Illuminate\Support\Facades\RateLimiter::availableIn($throttleKey);

            return back()->withErrors(['phone' => "Too many login attempts. Please wait {$seconds} seconds."])->withInput();
        }

        $customer = Customer::where('phone', $phone)->first();

        if (! $customer || ! $customer->password_hash || ! Hash::check($data['password'], $customer->password_hash)) {
            \Illuminate\Support\Facades\RateLimiter::hit($throttleKey, 60);

            return back()->withErrors(['phone' => 'Invalid phone number or password.'])->withInput();
        }

        if ($customer->is_blacklisted) {
            return back()->withErrors(['phone' => 'This account is currently restricted.']);
        }

        \Illuminate\Support\Facades\RateLimiter::clear($throttleKey);
        Auth::guard('customer')->login($customer, $request->boolean('remember'));
        $request->session()->regenerate();

        return redirect()->intended(route('customer.account'));
    }

    public function logout(Request $request)
    {
        Auth::guard('customer')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('storefront.home');
    }

    public function account()
    {
        $customer = Auth::guard('customer')->user();
        $orders = Order::with('items')
            ->where('customer_id', $customer->id)
            ->latest()
            ->paginate(15);

        return view('storefront.account', [
            'customer' => $customer,
            'orders' => $orders,
            'features' => $this->features->all(),
        ]);
    }

    public function updateProfile(Request $request)
    {
        $customer = Auth::guard('customer')->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:140'],
            'email' => ['nullable', 'email', 'max:180'],
            'address' => ['nullable', 'string', 'max:400'],
            'district' => ['nullable', 'string', 'max:80'],
            'area' => ['nullable', 'string', 'max:80'],
        ]);

        $customer->update($data);

        return back()->with('success', 'Profile details updated.');
    }

    public function changePassword(Request $request)
    {
        $customer = Auth::guard('customer')->user();
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($data['current_password'], (string) $customer->password_hash)) {
            return back()->withErrors(['current_password' => 'Current password is incorrect.']);
        }

        $customer->update(['password_hash' => Hash::make($data['password'])]);

        return back()->with('success', 'Account password changed.');
    }
}
