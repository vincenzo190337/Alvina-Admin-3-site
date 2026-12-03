<?php

namespace App\Services;

use App\Models\SecurityEventLog;
use App\Models\SecuritySession;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SecurityPolicyService
{
    public function validatePasswordComplexity(string $password, array $policy): array
    {
        $min = (int) ($policy['minPasswordLength'] ?? 8);
        $errors = [];

        if (strlen($password) < $min) {
            $errors[] = "Password must be at least {$min} characters.";
        }
        if (($policy['requireUppercase'] ?? false) && ! preg_match('/[A-Z]/', $password)) {
            $errors[] = 'Password must include an uppercase letter.';
        }
        if (($policy['requireLowercase'] ?? false) && ! preg_match('/[a-z]/', $password)) {
            $errors[] = 'Password must include a lowercase letter.';
        }
        if (($policy['requireNumber'] ?? false) && ! preg_match('/[0-9]/', $password)) {
            $errors[] = 'Password must include a numeric digit.';
        }
        if (($policy['requireSpecialChar'] ?? false) && ! preg_match('/[^A-Za-z0-9]/', $password)) {
            $errors[] = 'Password must include a special character.';
        }

        return $errors;
    }

    public function recordLoginSession(
        string $userId,
        string $userName,
        string $role,
        string $ipAddress,
        string $userAgent
    ): SecuritySession {
        return SecuritySession::create([
            'session_id' => 'SES-' . strtoupper(Str::random(12)),
            'user_id' => $userId,
            'user_name' => $userName,
            'role' => $role,
            'device' => str_contains(strtolower($userAgent), 'mobile') ? 'Mobile' : 'Desktop',
            'browser' => substr($userAgent, 0, 75),
            'ip_address' => $ipAddress,
            'status' => 'Active',
            'trusted' => false,
            'login_at' => now(),
            'last_activity_at' => now(),
        ]);
    }

    public function generateRecoveryCodes(int $count = 8): array
    {
        $plain = [];
        $hashed = [];
        for ($i = 0; $i < $count; $i++) {
            $code = strtoupper(Str::random(4) . '-' . Str::random(4));
            $plain[] = $code;
            $hashed[] = Hash::make($code);
        }

        return ['plain' => $plain, 'hashed' => $hashed];
    }

    public function logEvent(string $action, string $actor, string $detail, string $ipAddress): void
    {
        SecurityEventLog::create([
            'event_id' => 'SEC-' . strtoupper(Str::random(10)),
            'action' => $action,
            'actor' => $actor,
            'detail' => $detail,
            'ip_address' => $ipAddress,
            'occurred_at' => now(),
        ]);
    }
}
