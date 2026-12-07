<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateCredentialsRequest;
use App\Models\Customer;
use App\Models\SecurityEventLog;
use App\Models\SecuritySession;
use App\Models\SystemSetting;
use App\Services\SecurityPolicyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SecurityController extends Controller
{
    public function __construct(private readonly SecurityPolicyService $security)
    {
    }

    public function updateCredentials(UpdateCredentialsRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        if (! $user || ! Hash::check($data['currentPassword'], (string) ($user->password ?? ''))) {
            return response()->json(['error' => 'Current password verification failed.'], 403);
        }

        if (! empty($data['newPassword'])) {
            $policy = SystemSetting::where('key', 'security_settings')->value('value') ?? [];
            $errors = $this->security->validatePasswordComplexity($data['newPassword'], $policy);
            if (! empty($errors)) {
                return response()->json(['error' => implode(' ', $errors)], 422);
            }
            $user->password = $data['newPassword'];
        }

        $user->name = $data['newUsername'];
        $user->save();

        $this->security->logEvent('Admin Credentials Updated', $user->name, 'Username/password rotated cleanly', (string) $request->ip());

        return response()->json(['ok' => true, 'username' => $user->name]);
    }

    public function manage2FA(Request $request): JsonResponse
    {
        $action = (string) $request->input('action');
        $user = $request->user();
        if (! $user) {
            return response()->json(['error' => 'Authenticated admin user required.'], 401);
        }
        $userId = (string) $user->id;

        if ($action === 'setup') {
            $secret = strtoupper(bin2hex(random_bytes(10)));
            return response()->json([
                'ok' => true,
                'secret' => $secret,
                'otpauthUrl' => "otpauth://totp/ALVINA-ERP:{$userId}?secret={$secret}&issuer=ALVINA",
            ]);
        }

        if ($action === 'generate_recovery' || $action === 'enable') {
            $codes = $this->security->generateRecoveryCodes(8);
            DB::table('two_factor_secrets')->updateOrInsert(
                ['user_id' => $userId],
                [
                    'encrypted_secret' => $request->input('secret') ? encrypt((string) $request->input('secret')) : null,
                    'hashed_recovery_codes' => json_encode($codes['hashed']),
                    'enabled' => true,
                    'enabled_at' => now(),
                    'updated_at' => now(),
                ]
            );
            $user->two_factor_enabled = true;
            $user->save();
            $this->security->logEvent('2FA Updated', $user->name, "Action: {$action}", (string) $request->ip());

            return response()->json(['ok' => true, 'recoveryCodes' => $codes['plain']]);
        }

        if ($action === 'disable') {
            DB::table('two_factor_secrets')->where('user_id', $userId)->update(['enabled' => false]);
            $user->two_factor_enabled = false;
            $user->save();
            $this->security->logEvent('2FA Disabled', $user->name, '2FA disabled by administrator', (string) $request->ip());

            return response()->json(['ok' => true]);
        }

        return response()->json(['error' => 'Unsupported 2FA action.'], 400);
    }

    public function manageSessions(Request $request): JsonResponse
    {
        $action = (string) $request->input('action');
        $currentSession = (string) $request->header('X-Alvina-Session', '');

        $revokedCount = 0;
        if ($action === 'revoke' && $request->filled('sessionId')) {
            $revokedCount = SecuritySession::where('session_id', (string) $request->input('sessionId'))
                ->update(['status' => 'Revoked']);
        } elseif ($action === 'revoke_others') {
            $revokedCount = SecuritySession::where('session_id', '!=', $currentSession)
                ->where('status', 'Active')
                ->update(['status' => 'Revoked']);
        } elseif ($action === 'force_logout_user' && $request->filled('userId')) {
            $revokedCount = SecuritySession::where('user_id', (string) $request->input('userId'))
                ->update(['status' => 'Revoked']);
        }

        $this->security->logEvent('Session Control Executed', $request->user()?->name ?? 'Admin', "{$action} ({$revokedCount} revoked)", (string) $request->ip());

        return response()->json([
            'ok' => true,
            'revokedCount' => $revokedCount,
            'securitySessions' => SecuritySession::orderByDesc('last_activity_at')->limit(40)->get(),
        ]);
    }

    public function clearLogs(Request $request): JsonResponse
    {
        SecurityEventLog::truncate();
        $this->security->logEvent('Security Logs Cleared', $request->user()?->name ?? 'Admin', 'Log table cleared', (string) $request->ip());

        return response()->json(['ok' => true]);
    }

    public function privacyRequest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'requestType' => ['required', 'string', 'in:export,anonymize'],
        ]);

        $customer = Customer::where('phone', $data['phone'])->firstOrFail();

        if ($data['requestType'] === 'anonymize') {
            $customer->update([
                'name' => 'Anonymized Customer',
                'phone' => 'ANON-' . $customer->id,
                'email' => null,
                'address' => '[REDACTED]',
            ]);
            return response()->json(['ok' => true, 'status' => 'Anonymized']);
        }

        return response()->json([
            'ok' => true,
            'exportBundle' => [
                'customer' => $customer,
                'orders' => $customer->orders()->with('items')->get(),
            ],
        ]);
    }
}
