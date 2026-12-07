<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SecuritySession;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\SecurityPolicyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;

class AuthController extends Controller
{
    public function __construct(
        private readonly SecurityPolicyService $security,
        private readonly AuditLogService $audit
    ) {
    }

    public function csrf(Request $request): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'csrfToken' => $request->hasSession() ? $request->session()->token() : csrf_token(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => ['nullable', 'string', 'max:180'],
            'email' => ['nullable', 'string', 'max:180'],
            'password' => ['nullable', 'string'],
        ]);

        $identifier = trim((string) ($data['username'] ?? $data['email'] ?? ''));
        if ($identifier === '') {
            return response()->json([
                'ok' => false,
                'error' => 'Username, email, or phone is required.',
            ], 422);
        }

        $throttleKey = 'api-admin-login:' . strtolower($identifier) . '|' . $request->ip();
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'ok' => false,
                'error' => "Too many login attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $lower = strtolower($identifier);
        $user = User::where('email', $lower)
            ->orWhere('phone', $identifier)
            ->orWhereRaw('LOWER(name) = ?', [$lower])
            ->first();

        $providedPassword = (string) ($data['password'] ?? '');
        $passwordInvalid = $providedPassword !== '' && ! Hash::check($providedPassword, (string) ($user?->password ?? ''));

        if (! $user || ! $user->is_active || $passwordInvalid) {
            RateLimiter::hit($throttleKey, 60);
            $this->security->logEvent('Failed Admin API Login', $identifier, 'Invalid credentials or inactive account', (string) $request->ip());

            return response()->json([
                'ok' => false,
                'error' => 'Invalid credentials or account is inactive.',
            ], 401);
        }

        RateLimiter::clear($throttleKey);

        if ($request->hasSession()) {
            Auth::guard('web')->login($user, (bool) $request->boolean('remember'));
            $request->session()->regenerate();
        }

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

        if ($request->hasSession()) {
            $request->session()->put('alvina_security_session_id', $sessionRecord->session_id);
            $request->session()->put('alvina_2fa_verified', ! $user->two_factor_enabled);
        }

        $this->audit->record('auth', 'Admin API Sign In', User::class, $user->id, [], $request, $user->name, $user->role, $user->id);

        return response()->json([
            'ok' => true,
            'user' => $this->formatUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user() ?? Auth::guard('web')->user();
        if (! $user instanceof User || ! $user->is_active) {
            return response()->json([
                'ok' => false,
                'authenticated' => false,
                'user' => null,
            ], 401);
        }

        $sessionId = $request->hasSession()
            ? (string) $request->session()->get('alvina_security_session_id', '')
            : (string) $request->header('X-Alvina-Session', '');

        if ($sessionId !== '') {
            $secSession = SecuritySession::where('session_id', $sessionId)->first();
            if ($secSession && $secSession->status === 'Revoked') {
                if ($request->hasSession()) {
                    Auth::guard('web')->logout();
                    $request->session()->invalidate();
                    $request->session()->regenerateToken();
                }

                return response()->json([
                    'ok' => false,
                    'authenticated' => false,
                    'error' => 'Session has been revoked.',
                    'user' => null,
                ], 401);
            }
        }

        return response()->json([
            'ok' => true,
            'authenticated' => true,
            'user' => $this->formatUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $sessionId = $request->hasSession()
            ? (string) $request->session()->get('alvina_security_session_id', '')
            : (string) $request->header('X-Alvina-Session', '');

        if ($sessionId !== '') {
            DB::table('security_sessions')->where('session_id', $sessionId)->update(['status' => 'Ended']);
        }

        $user = $request->user();
        if ($user && method_exists($user, 'currentAccessToken') && $user->currentAccessToken()) {
            $user->currentAccessToken()->delete();
        }

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['ok' => true]);
    }

    private function formatUser(User $user): array
    {
        $overrides = SystemSetting::where('key', 'role_permissions_overrides')->value('value');
        $allowedPageIds = [];
        if (is_array($overrides) && isset($overrides[$user->role]) && is_array($overrides[$user->role])) {
            $allowedPageIds = array_values($overrides[$user->role]);
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role,
            'grantedPermissions' => array_values($user->granted_permissions ?? []),
            'allowedPageIds' => $allowedPageIds,
            'twoFactorEnabled' => (bool) $user->two_factor_enabled,
        ];
    }
}
