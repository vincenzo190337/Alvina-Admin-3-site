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
        $settingsRows = SystemSetting::whereIn('key', ['maintenance_settings', 'system_maintenance_settings', 'maintenance_config'])
            ->pluck('value', 'key');

        $maintenance = [];
        foreach (['maintenance_config', 'system_maintenance_settings', 'maintenance_settings'] as $key) {
            if (is_array($settingsRows->get($key))) {
                $maintenance = array_merge($maintenance, $settingsRows->get($key));
            }
        }

        $active = $scope === 'admin'
            ? (bool) ($maintenance['admin_maintenance'] ?? $maintenance['adminMaintenance'] ?? false)
            : (bool) ($maintenance['website_maintenance'] ?? $maintenance['websiteMaintenance'] ?? false);

        if (! $active) {
            return $next($request);
        }

        $userRole = $request->user()?->role ?? '';
        if (($maintenance['allowedAdminAccess'] ?? $maintenance['allowed_admin_access'] ?? true) && in_array($userRole, ['Founder', 'Super Admin'], true)) {
            return $next($request);
        }

        $allowedIps = array_filter(array_map('trim', explode(',', (string) ($maintenance['allowedIps'] ?? ''))));
        if (in_array($request->ip(), $allowedIps, true)) {
            return $next($request);
        }

        $title = (string) ($maintenance['maintenanceTitle'] ?? 'ALVINA — Scheduled Maintenance');
        $message = (string) ($maintenance['maintenanceMessage'] ?? 'We are performing scheduled maintenance and will return shortly.');

        if ($request->expectsJson() || $request->is('api/*')) {
            return response()->json([
                'maintenance' => true,
                'title' => $title,
                'message' => $message,
            ], 503);
        }

        if (view()->exists('errors.maintenance')) {
            return response()->view('errors.maintenance', [
                'title' => $title,
                'message' => $message,
            ], 503);
        }

        return response("<h1>{$title}</h1><p>{$message}</p>", 503);
    }
}
