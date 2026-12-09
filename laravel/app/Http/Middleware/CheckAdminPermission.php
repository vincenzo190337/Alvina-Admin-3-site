<?php

namespace App\Http\Middleware;

use App\Models\SecuritySession;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckAdminPermission
{
    public function handle(Request $request, Closure $next, string ...$requiredPermissions): Response
    {
        $user = $request->user();
        if (! $user instanceof User || ! $user->is_active) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json(['error' => 'Unauthenticated or inactive admin session required.'], 401);
            }

            return redirect()->route('admin.login');
        }

        // Enforce immediate server-side session revocation check
        $sessionId = (string) ($request->header('X-Alvina-Session') ?: ($request->hasSession() ? $request->session()->get('alvina_security_session_id') : ''));
        if ($sessionId !== '') {
            $session = SecuritySession::where('session_id', $sessionId)->first();
            if ($session && $session->status === 'Revoked') {
                if ($request->expectsJson() || $request->is('api/*')) {
                    return response()->json(['error' => 'Session has been revoked by Administrator.'], 401);
                }

                return redirect()->route('admin.login')->withErrors(['email' => 'Session revoked by Administrator.']);
            }
        }

        $role = $user->role ?? 'Staff';
        if (in_array($role, ['Founder', 'Super Admin'], true)) {
            return $next($request);
        }

        $granted = is_array($user->granted_permissions ?? null) ? $user->granted_permissions : [];
        foreach ($requiredPermissions as $permGroup) {
            $alternatives = array_values(array_filter(array_map('trim', explode('|', $permGroup))));
            $matched = false;
            foreach ($alternatives as $perm) {
                if (in_array($perm, $granted, true)) {
                    $matched = true;
                    break;
                }
            }
            if (! $matched) {
                if ($request->expectsJson() || $request->is('api/*')) {
                    return response()->json([
                        'error' => "Permission denied. Missing required capability: {$permGroup}",
                    ], 403);
                }

                return redirect()->route('admin.dashboard')
                    ->withErrors(['permission' => "Permission denied. Missing required capability: {$permGroup}"]);
            }
        }

        return $next($request);
    }
}
