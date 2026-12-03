<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class FounderOnlyMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user || ($user->role ?? '') !== 'Founder') {
            return response()->json([
                'error' => 'Danger Zone actions are strictly restricted to the Founder role.',
            ], 403);
        }

        return $next($request);
    }
}
