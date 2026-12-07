<?php

namespace App\Services;

use App\Models\OtpRecord;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class OtpService
{
    public const RESEND_COOLDOWN_SECONDS = 60;
    public const EXPIRY_MINUTES = 5;
    public const MAX_ATTEMPTS = 5;

    public function __construct(
        private readonly NotificationService $notifications
    ) {
    }

    public function send(string $phone, string $purpose = 'verify', ?string $ipAddress = null): array
    {
        $normalized = $this->normalizePhone($phone);
        if (! preg_match('/^01[3-9]\d{8}$/', $normalized)) {
            throw new RuntimeException('Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).');
        }

        $latest = OtpRecord::where('phone', $normalized)
            ->where('purpose', $purpose)
            ->latest('id')
            ->first();

        if ($latest && $latest->resend_available_at && $latest->resend_available_at->isFuture()) {
            $wait = max(1, (int) now()->diffInSeconds($latest->resend_available_at, false));
            throw new RuntimeException("Please wait {$wait} seconds before requesting another OTP.");
        }

        // Invalidate any older unverified codes for this number + purpose
        OtpRecord::where('phone', $normalized)
            ->where('purpose', $purpose)
            ->whereNull('verified_at')
            ->update(['expires_at' => now()]);

        $code = (string) random_int(100000, 999999);

        $record = OtpRecord::create([
            'phone' => $normalized,
            'purpose' => $purpose,
            'otp_hash' => Hash::make($code),
            'attempts' => 0,
            'max_attempts' => self::MAX_ATTEMPTS,
            'resend_available_at' => now()->addSeconds(self::RESEND_COOLDOWN_SECONDS),
            'expires_at' => now()->addMinutes(self::EXPIRY_MINUTES),
            'ip_address' => $ipAddress,
        ]);

        $message = "ALVINA verification code: {$code}. Valid for " . self::EXPIRY_MINUTES . ' minutes.';
        $delivery = $this->notifications->dispatchSms($normalized, $message, 'otp');

        return [
            'ok' => true,
            'otp_id' => $record->id,
            'phone' => $normalized,
            'cooldown_seconds' => self::RESEND_COOLDOWN_SECONDS,
            'expires_at' => $record->expires_at->toIso8601String(),
            'channel_status' => $delivery->status,
        ];
    }

    public function verify(string $phone, string $code, string $purpose = 'verify'): bool
    {
        $normalized = $this->normalizePhone($phone);
        $record = OtpRecord::where('phone', $normalized)
            ->where('purpose', $purpose)
            ->whereNull('verified_at')
            ->latest('id')
            ->first();

        if (! $record) {
            throw new RuntimeException('No active OTP request found for this number.');
        }

        if ($record->expires_at->isPast()) {
            throw new RuntimeException('OTP has expired. Please request a new code.');
        }

        if ($record->attempts >= $record->max_attempts) {
            throw new RuntimeException('Maximum verification attempts reached. Request a new OTP.');
        }

        $record->increment('attempts');

        if (! Hash::check(trim($code), $record->otp_hash)) {
            throw new RuntimeException('Invalid OTP code.');
        }

        $record->update(['verified_at' => now()]);

        return true;
    }

    public function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/[^0-9]/', '', $phone) ?? '';
        if (str_starts_with($digits, '880') && strlen($digits) === 13) {
            return '0' . substr($digits, 3);
        }
        if (str_starts_with($digits, '1') && strlen($digits) === 10) {
            return '0' . $digits;
        }
        if (strlen($digits) > 11 && str_starts_with(substr($digits, -11), '01')) {
            return substr($digits, -11);
        }

        return $digits;
    }
}
