<?php

namespace App\Services;

use App\Models\IntegrationProvider;

class IntegrationGatewayService
{
    public function __construct(private readonly EncryptionService $encryption)
    {
    }

    public function getConnectedMessagingStatus(): array
    {
        $sms = IntegrationProvider::where('provider_key', 'sms')->where('enabled', true)->first();
        $wa = IntegrationProvider::where('provider_key', 'whatsapp')->where('enabled', true)->first();
        $email = IntegrationProvider::where('provider_key', 'smtp')->where('enabled', true)->first();

        return [
            'smsConnected' => (bool) ($sms && ! empty($sms->encrypted_credentials)),
            'whatsappConnected' => (bool) ($wa && ! empty($wa->encrypted_credentials)),
            'emailConnected' => (bool) ($email && ! empty($email->encrypted_credentials)),
        ];
    }

    public function upsertProvider(string $key, string $category, string $displayName, bool $enabled, string $mode, array $credentials): IntegrationProvider
    {
        $encrypted = ! empty($credentials) ? $this->encryption->encryptJson($credentials) : null;

        return IntegrationProvider::updateOrCreate(
            ['provider_key' => $key],
            [
                'category' => $category,
                'display_name' => $displayName,
                'enabled' => $enabled,
                'mode' => $mode,
                'encrypted_credentials' => $encrypted,
                'last_verified_at' => now(),
                'last_status' => $enabled ? 'Connected' : 'Disconnected',
            ]
        );
    }
}
