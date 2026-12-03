<?php

namespace App\Http\Middleware;

use App\Models\ApiKeyRecord;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiV1Token
{
    public function handle(Request $request, Closure $next, string $requiredScope = ''): Response
    {
        $rawToken = $request->bearerToken() ?: $request->header('x-api-key');
        if (! $rawToken) {
            return response()->json(['error' => 'Missing Bearer or x-api-key token.'], 401);
        }

        $hash = hash('sha256', $rawToken);
        $record = ApiKeyRecord::where('token_hash', $hash)->where('status', 'Active')->first();

        if (! $record || ($record->expires_at && $record->expires_at->isPast())) {
            return response()->json(['error' => 'Invalid or expired API token.'], 401);
        }

        if ($requiredScope !== '' && ! in_array($requiredScope, $record->permissions ?? [], true)) {
            return response()->json(['error' => "Insufficient token scope: {$requiredScope}"], 403);
        }

        $record->increment('usage_count');
        $record->update(['last_used_at' => now()]);
        $request->attributes->set('api_token_record', $record);

        return $next($request);
    }
}
