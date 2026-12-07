<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class FounderOnlyMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user instanceof User || ! $user->is_active || ($user->role ?? '') !== 'Founder') {
            $message = 'Danger Zone actions are strictly restricted to the Founder role.';
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json(['error' => $message], 403);
            }

            abort(403, $message);
        }

        return $next($request);
    }
}
