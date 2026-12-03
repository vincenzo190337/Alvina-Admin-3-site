<?php

namespace App\Http\Middleware;

use App\Models\SystemSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnforceMaintenanceMode
{
    public function handle(Request $request, Closure $next, string $scope = 'website'): Response
    {
        $maintenance = SystemSetting::where('key', 'maintenance_config')->value('value') ?? [];
        $active = $scope === 'admin'
            ? (bool) ($maintenance['adminMaintenance'] ?? false)
            : (bool) ($maintenance['websiteMaintenance'] ?? false);

        if (! $active) {
            return $next($request);
        }

        // Bypass for Founder/Super Admin or allowlisted IPs
        $userRole = $request->user()?->role ?? '';
        if (($maintenance['allowedAdminAccess'] ?? true) && in_array($userRole, ['Founder', 'Super Admin'], true)) {
            return $next($request);
        }

        $allowedIps = array_filter(array_map('trim', explode(',', (string) ($maintenance['allowedIps'] ?? ''))));
        if (in_array($request->ip(), $allowedIps, true)) {
            return $next($request);
        }

        return response()->json([
            'maintenance' => true,
            'title' => $maintenance['maintenanceTitle'] ?? 'ALVINA — Scheduled Maintenance',
            'message' => $maintenance['maintenanceMessage'] ?? 'We are performing scheduled maintenance and will return shortly.',
        ], 503);
    }
}
