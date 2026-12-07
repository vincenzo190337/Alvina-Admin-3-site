<?php

namespace App\Http\Middleware;

use App\Models\SecuritySession;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class AdminSessionGuard
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user() ?? Auth::guard('web')->user();

        if (! $user instanceof User || ! $user->is_active) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json(['error' => 'Authenticated active admin session required.'], 401);
            }

            return redirect()->route('admin.login');
        }

        $sessionId = (string) ($request->session()->get('alvina_security_session_id') ?: $request->header('X-Alvina-Session', ''));
        if ($sessionId !== '') {
            $secSession = SecuritySession::where('session_id', $sessionId)->first();
            if ($secSession && $secSession->status === 'Revoked') {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                if ($request->expectsJson() || $request->is('api/*')) {
                    return response()->json(['error' => 'Session has been revoked.'], 401);
                }

                return redirect()->route('admin.login')->withErrors([
                    'email' => 'Your session was revoked by an administrator.',
                ]);
            }

            if ($secSession) {
                $secSession->update(['last_activity_at' => now()]);
            }
        }

        if ($user->two_factor_enabled && ! $request->session()->get('alvina_2fa_verified', false) && ! $request->routeIs('admin.2fa.*')) {
            return redirect()->route('admin.2fa.challenge');
        }

        return $next($request);
    }
}
