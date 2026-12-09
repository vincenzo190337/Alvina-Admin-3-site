<?php

namespace App\Services\AiOrder;

use App\Models\AiOrder\AiOrderAuditLog;
use App\Models\AiOrder\AiOrderSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class AiOrderExtractionService
{
    public function extractFromRawText(string $rawText, string $actor = 'Admin'): AiOrderSession
    {
        $apiKey = env('GEMINI_API_KEY');
        if (!$apiKey) {
            throw new \RuntimeException('GEMINI_API_KEY is missing in Laravel environment.');
        }

        $res = Http::post(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={$apiKey}",
            [
                'contents' => [[
                    'parts' => [[
                        'text' => "Extract Bangla/English/Banglish fashion order JSON without hallucinating missing phone/address/price fields:\n\n{$rawText}",
                    ]],
                ]],
                'generationConfig' => ['responseMimeType' => 'application/json'],
            ]
        )->throw();

        $jsonText = data_get($res->json(), 'candidates.0.content.parts.0.text', '{}');
        $parsed = json_decode($jsonText, true) ?: [];

        $session = AiOrderSession::create([
            'idempotency_key' => 'aio-' . uniqid(),
            'raw_input_text' => $rawText,
            'extraction_json' => $parsed,
            'billing_json' => [
                'subtotal' => 0,
                'discountAmount' => (float) ($parsed['discountAmount'] ?? 0),
                'deliveryCharge' => 80,
                'grandTotal' => 80,
                'advancePaid' => (float) ($parsed['advancePaid'] ?? 0),
                'dueAmount' => 80,
            ],
            'status' => 'Analyzed',
            'created_by' => $actor,
        ]);

        AiOrderAuditLog::create([
            'session_id' => $session->id,
            'action' => 'ANALYZE',
            'actor' => $actor,
            'details' => 'Extracted AI Order information via Gemini structured JSON.',
        ]);

        return $session;
    }

    public function generateBill(AiOrderSession $session, string $actor = 'Admin'): AiOrderSession
    {
        return DB::transaction(function () use ($session, $actor) {
            if ($session->created_invoice_id) {
                AiOrderAuditLog::create([
                    'session_id' => $session->id,
                    'action' => 'DUPLICATE_BLOCKED',
                    'actor' => $actor,
                    'details' => 'Prevented duplicate invoice generation on billed AI order session.',
                ]);
                return $session;
            }

            $billing = $session->billing_json;
            $invoiceId = random_int(10000, 99999);
            $session->update([
                'status' => 'Billed',
                'created_invoice_id' => $invoiceId,
            ]);

            AiOrderAuditLog::create([
                'session_id' => $session->id,
                'action' => 'GENERATE_INVOICE',
                'actor' => $actor,
                'details' => "Generated Invoice #{$invoiceId} (Total: {$billing['grandTotal']}, Due: {$billing['dueAmount']}).",
            ]);

            return $session;
        });
    }
}
