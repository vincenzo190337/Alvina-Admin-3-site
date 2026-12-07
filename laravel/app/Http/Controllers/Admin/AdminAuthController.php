<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminLoginRequest;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\SecurityPolicyService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AdminAuthController extends Controller
{
    public function __construct(
        private readonly SecurityPolicyService $security,
        private readonly AuditLogService $audit
    ) {
    }

    public function showLogin()
    {
        if (Auth::guard('web')->check()) {
            return redirect()->route('admin.dashboard');
        }

        return view('admin.auth.login');
    }

    public function login(AdminLoginRequest $request)
    {
        $data = $request->validated();
        $throttleKey = 'admin-login:' . strtolower($data['email']) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return back()->withErrors([
                'email' => "Too many sign-in attempts. Please wait {$seconds} seconds.",
            ])->onlyInput('email');
        }

        $user = User::where('email', strtolower(trim($data['email'])))->first();

        if (! $user || ! $user->is_active || ! Hash::check($data['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 60);
            $this->security->logEvent('Failed Admin Login', $data['email'], 'Invalid credentials', (string) $request->ip());

            return back()->withErrors([
                'email' => 'Invalid email or password.',
            ])->onlyInput('email');
        }

        RateLimiter::clear($throttleKey);
        Auth::guard('web')->login($user, (bool) ($data['remember'] ?? false));
        $request->session()->regenerate();

        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $request->ip(),
        ]);

        $sessionRecord = $this->security->recordLoginSession(
            (string) $user->id,
            $user->name,
            $user->role,
            (string) $request->ip(),
            (string) $request->userAgent()
        );

        $request->session()->put('alvina_security_session_id', $sessionRecord->session_id);
        $request->session()->put('alvina_2fa_verified', ! $user->two_factor_enabled);

        $this->audit->record('auth', 'Admin Sign In', User::class, $user->id, [], $request);

        if ($user->two_factor_enabled) {
            return redirect()->route('admin.2fa.challenge');
        }

        return redirect()->intended(route('admin.dashboard'));
    }

    public function showTwoFactorChallenge()
    {
        return view('admin.auth.two-factor');
    }

    public function verifyTwoFactor(Request $request)
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:20']]);
        $user = Auth::guard('web')->user();
        $throttleKey = 'admin-2fa:' . $user->id . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return back()->withErrors(['code' => "Too many verification attempts. Wait {$seconds} seconds."]);
        }

        $record = DB::table('two_factor_secrets')->where('user_id', (string) $user->id)->first();

        if (! $record || ! $record->enabled) {
            $request->session()->put('alvina_2fa_verified', true);

            return redirect()->route('admin.dashboard');
        }

        $codeInput = trim($data['code']);

        // 1. Verify Google2FA TOTP 6-digit code if encrypted secret exists
        if (! empty($record->encrypted_secret) && class_exists(\PragmaRX\Google2FA\Google2FA::class)) {
            try {
                $secret = \Illuminate\Support\Facades\Crypt::decryptString((string) $record->encrypted_secret);
                $google2fa = new \PragmaRX\Google2FA\Google2FA();
                if ($google2fa->verifyKey($secret, preg_replace('/\s+/', '', $codeInput))) {
                    RateLimiter::clear($throttleKey);
                    $request->session()->put('alvina_2fa_verified', true);
                    $this->security->logEvent('Admin 2FA Verified (TOTP)', $user->email, 'Verified via authenticator code', (string) $request->ip());

                    return redirect()->intended(route('admin.dashboard'));
                }
            } catch (\Throwable) {
                // Fall through to recovery code verification
            }
        }

        // 2. Verify single-use hashed recovery code
        $recoveryHashes = json_decode((string) $record->hashed_recovery_codes, true) ?: [];
        foreach ($recoveryHashes as $idx => $hash) {
            if (Hash::check(strtoupper($codeInput), (string) $hash)) {
                unset($recoveryHashes[$idx]);
                DB::table('two_factor_secrets')->where('user_id', (string) $user->id)->update([
                    'hashed_recovery_codes' => json_encode(array_values($recoveryHashes)),
                ]);
                RateLimiter::clear($throttleKey);
                $request->session()->put('alvina_2fa_verified', true);
                $this->security->logEvent('Admin 2FA Verified (Recovery)', $user->email, 'Verified via one-time recovery code', (string) $request->ip());

                return redirect()->intended(route('admin.dashboard'));
            }
        }

        RateLimiter::hit($throttleKey, 60);
        $this->security->logEvent('Failed Admin 2FA', $user->email, 'Invalid TOTP or recovery code', (string) $request->ip());

        return back()->withErrors(['code' => 'Invalid authenticator or recovery code.']);
    }

    public function showForgotPassword()
    {
        return view('admin.auth.forgot-password');
    }

    public function sendResetToken(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $throttleKey = 'admin-reset:' . $request->ip();
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return back()->withErrors(['email' => "Please wait {$seconds} seconds before requesting another reset."]);
        }
        RateLimiter::hit($throttleKey, 60);

        $user = User::where('email', strtolower(trim($data['email'])))->where('is_active', true)->first();

        if ($user) {
            $token = Str::random(64);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                ['token' => Hash::make($token), 'created_at' => now()]
            );
            $this->security->logEvent('Password Reset Requested', $user->email, 'Reset token generated', (string) $request->ip());
        }

        return back()->with('status', 'If an active administrator email matches, password reset instructions have been issued.');
    }

    public function showResetPassword(string $token)
    {
        return view('admin.auth.reset-password', ['token' => $token]);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = strtolower(trim($data['email']));
        $reset = DB::table('password_reset_tokens')->where('email', $email)->first();

        $expired = ! $reset || ! $reset->created_at || now()->subMinutes(60)->isAfter($reset->created_at);
        if ($expired || ! Hash::check($data['token'], (string) $reset->token)) {
            return back()->withErrors(['email' => 'Invalid or expired password reset token.']);
        }

        $user = User::where('email', $email)->where('is_active', true)->firstOrFail();
        $user->update(['password' => $data['password']]);
        DB::table('password_reset_tokens')->where('email', $email)->delete();
        $this->security->logEvent('Password Reset Completed', $user->email, 'Admin password updated via token', (string) $request->ip());

        return redirect()->route('admin.login')->with('status', 'Password updated. Please sign in.');
    }

    public function logout(Request $request)
    {
        $sessionId = $request->session()->get('alvina_security_session_id');
        if ($sessionId) {
            DB::table('security_sessions')->where('session_id', $sessionId)->update(['status' => 'Ended']);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }
}
