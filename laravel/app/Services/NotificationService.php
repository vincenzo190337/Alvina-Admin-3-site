<?php

namespace App\Services;

use App\Models\IntegrationProvider;
use App\Models\NotificationRecord;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;

class NotificationService
{
    public function __construct(
        private readonly EncryptionService $encryption,
        private readonly IntegrationGatewayService $integrations
    ) {
    }

    public function sendInApp(
        string $title,
        string $message,
        string $category = 'general',
        string $recipientType = 'admin',
        ?int $recipientId = null,
        array $metadata = []
    ): NotificationRecord {
        return NotificationRecord::create([
            'channel' => 'in_app',
            'recipient_type' => $recipientType,
            'recipient_id' => $recipientId,
            'title' => $title,
            'message' => $message,
            'category' => $category,
            'status' => 'Sent',
            'metadata' => $metadata,
        ]);
    }

    public function dispatchSms(string $phone, string $message, string $category = 'sms'): NotificationRecord
    {
        $provider = IntegrationProvider::where('provider_key', 'sms')->where('enabled', true)->first();
        $creds = [];
        if ($provider && $provider->encrypted_credentials) {
            try {
                $creds = $this->encryption->decryptJson($provider->encrypted_credentials);
            } catch (\Throwable) {
                $creds = [];
            }
        }

        $url = (string) ($creds['url'] ?? config('services.sms.url', ''));
        $apiKey = (string) ($creds['api_key'] ?? config('services.sms.api_key', ''));
        $senderId = (string) ($creds['sender_id'] ?? config('services.sms.sender_id', 'ALVINA'));

        $status = 'Queued';
        $meta = ['configured' => $url !== '' && $apiKey !== ''];

        if ($url !== '' && $apiKey !== '') {
            try {
                $response = Http::timeout(8)->post($url, [
                    'api_key' => $apiKey,
                    'senderid' => $senderId,
                    'number' => $phone,
                    'message' => $message,
                ]);
                $status = $response->successful() ? 'Sent' : 'Failed';
                $meta['http_status'] = $response->status();
            } catch (\Throwable $e) {
                $status = 'Failed';
                $meta['error'] = $e->getMessage();
            }
        }

        return NotificationRecord::create([
            'channel' => 'sms',
            'recipient_type' => 'customer',
            'recipient_target' => $phone,
            'title' => 'SMS Notification',
            'message' => $message,
            'category' => $category,
            'status' => $status,
            'metadata' => $meta,
        ]);
    }

    public function dispatchWhatsApp(string $phone, string $message, string $category = 'whatsapp'): NotificationRecord
    {
        $provider = IntegrationProvider::where('provider_key', 'whatsapp')->where('enabled', true)->first();
        $creds = [];
        if ($provider && $provider->encrypted_credentials) {
            try {
                $creds = $this->encryption->decryptJson($provider->encrypted_credentials);
            } catch (\Throwable) {
                $creds = [];
            }
        }

        $token = (string) ($creds['token'] ?? config('services.whatsapp.token', ''));
        $phoneNumberId = (string) ($creds['phone_number_id'] ?? config('services.whatsapp.phone_number_id', ''));

        $status = 'Queued';
        $meta = ['configured' => $token !== '' && $phoneNumberId !== ''];

        if ($token !== '' && $phoneNumberId !== '') {
            try {
                $response = Http::withToken($token)
                    ->timeout(8)
                    ->post("https://graph.facebook.com/v20.0/{$phoneNumberId}/messages", [
                        'messaging_product' => 'whatsapp',
                        'to' => preg_replace('/[^0-9]/', '', $phone),
                        'type' => 'text',
                        'text' => ['body' => $message],
                    ]);
                $status = $response->successful() ? 'Sent' : 'Failed';
                $meta['http_status'] = $response->status();
            } catch (\Throwable $e) {
                $status = 'Failed';
                $meta['error'] = $e->getMessage();
            }
        }

        return NotificationRecord::create([
            'channel' => 'whatsapp',
            'recipient_type' => 'customer',
            'recipient_target' => $phone,
            'title' => 'WhatsApp Notification',
            'message' => $message,
            'category' => $category,
            'status' => $status,
            'metadata' => $meta,
        ]);
    }

    public function dispatchEmail(string $email, string $subject, string $body, string $category = 'email'): NotificationRecord
    {
        $status = 'Queued';
        $meta = [];

        if (filter_var($email, FILTER_VALIDATE_EMAIL) && config('mail.mailers.smtp.host')) {
            try {
                Mail::raw($body, function ($message) use ($email, $subject): void {
                    $message->to($email)->subject($subject);
                });
                $status = 'Sent';
            } catch (\Throwable $e) {
                $status = 'Failed';
                $meta['error'] = $e->getMessage();
            }
        }

        return NotificationRecord::create([
            'channel' => 'email',
            'recipient_type' => 'customer',
            'recipient_target' => $email,
            'title' => $subject,
            'message' => $body,
            'category' => $category,
            'status' => $status,
            'metadata' => $meta,
        ]);
    }
}
