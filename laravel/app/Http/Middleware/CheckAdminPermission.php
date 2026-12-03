<?php

namespace App\Http\Middleware;

use App\Models\SecuritySession;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckAdminPermission
{
    public function handle(Request $request, Closure $next, string ...$requiredPermissions): Response
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['error' => 'Unauthenticated admin session required.'], 401);
        }

        // Enforce immediate server-side session revocation check
        $sessionId = $request->header('X-Alvina-Session');
        if ($sessionId) {
            $session = SecuritySession::where('session_id', $sessionId)->first();
            if ($session && $session->status === 'Revoked') {
                return response()->json(['error' => 'Session has been revoked by Administrator.'], 401);
            }
        }

        $role = $user->role ?? 'Staff';
        if (in_array($role, ['Founder', 'Super Admin'], true)) {
            return $next($request);
        }

        $granted = is_array($user->granted_permissions ?? null) ? $user->granted_permissions : [];
        foreach ($requiredPermissions as $perm) {
            if (! in_array($perm, $granted, true)) {
                return response()->json([
                    'error' => "Permission denied. Missing required capability: {$perm}",
                ], 403);
            }
        }

        return $next($request);
    }
}
