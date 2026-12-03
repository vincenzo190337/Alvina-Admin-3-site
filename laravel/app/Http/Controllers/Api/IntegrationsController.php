<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiKeyRecord;
use App\Models\IntegrationProvider;
use App\Services\IntegrationGatewayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class IntegrationsController extends Controller
{
    public function __construct(private readonly IntegrationGatewayService $gateway)
    {
    }

    public function overview(): JsonResponse
    {
        return response()->json([
            'providers' => IntegrationProvider::all(),
            'messagingStatus' => $this->gateway->getConnectedMessagingStatus(),
            'activeTokensCount' => ApiKeyRecord::where('status', 'Active')->count(),
        ]);
    }

    public function saveProvider(Request $request): JsonResponse
    {
        $data = $request->validate([
            'providerKey' => ['required', 'string', 'max:60'],
            'category' => ['required', 'string', 'max:40'],
            'displayName' => ['required', 'string', 'max:120'],
            'enabled' => ['boolean'],
            'mode' => ['string', 'in:Sandbox,Live'],
            'credentials' => ['array'],
        ]);

        $provider = $this->gateway->upsertProvider(
            $data['providerKey'],
            $data['category'],
            $data['displayName'],
            (bool) ($data['enabled'] ?? true),
            $data['mode'] ?? 'Sandbox',
            $data['credentials'] ?? []
        );

        return response()->json(['ok' => true, 'provider' => $provider]);
    }

    public function createToken(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'permissions' => ['required', 'array', 'min:1'],
        ]);

        $plainToken = 'alv_live_' . Str::random(40);
        $record = ApiKeyRecord::create([
            'key_id' => 'KEY-' . strtoupper(Str::random(8)),
            'name' => $data['name'],
            'key_prefix' => substr($plainToken, 0, 14),
            'token_hash' => hash('sha256', $plainToken),
            'permissions' => $data['permissions'],
            'status' => 'Active',
            'created_by' => $request->user()?->name ?? 'Admin',
        ]);

        return response()->json([
            'ok' => true,
            'plainTokenOnce' => $plainToken,
            'token' => $record,
        ], 201);
    }
}
