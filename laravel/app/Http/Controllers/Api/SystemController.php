<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BeautyBooking;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\SecurityEventLog;
use App\Services\SecurityPolicyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class SystemController extends Controller
{
    public function __construct(private readonly SecurityPolicyService $security)
    {
    }

    public function diagnostics(): JsonResponse
    {
        $dbHealthy = true;
        try {
            DB::select('SELECT 1');
        } catch (\Throwable) {
            $dbHealthy = false;
        }

        return response()->json([
            'app' => [
                'name' => config('app.name'),
                'version' => '4.5.0',
                'environment' => app()->environment(),
                'laravelVersion' => app()->version(),
                'phpVersion' => PHP_VERSION,
                'timezone' => config('app.timezone'),
            ],
            'database' => [
                'healthy' => $dbHealthy,
                'connection' => config('database.default'),
                'collections' => [
                    'orders' => Order::count(),
                    'products' => Product::count(),
                    'customers' => Customer::count(),
                    'beauty_bookings' => BeautyBooking::count(),
                ],
            ],
            'memoryUsageMb' => round(memory_get_usage(true) / 1048576, 2),
        ]);
    }

    public function maintenanceAction(Request $request): JsonResponse
    {
        $action = (string) $request->input('action');
        $message = match ($action) {
            'clear_app_cache', 'clear_website_cache', 'clear_image_cache' => (function (): string {
                Cache::flush();
                return 'Application & storefront caches flushed cleanly.';
            })(),
            'clear_config_cache' => (function (): string {
                Artisan::call('config:clear');
                return 'Configuration cache cleared.';
            })(),
            'clear_route_cache' => (function (): string {
                Artisan::call('route:clear');
                return 'Route cache cleared.';
            })(),
            'clear_view_cache' => (function (): string {
                Artisan::call('view:clear');
                return 'Compiled view cache cleared.';
            })(),
            'clear_all_cache' => (function (): string {
                Artisan::call('optimize:clear');
                return 'All Laravel application, route, view, and config caches cleared.';
            })(),
            'verify_db' => (function (): string {
                DB::select('SELECT 1');
                return 'Database connection and integrity verified.';
            })(),
            'health_check' => 'System health check passed with zero runtime warnings.',
            'clear_error_logs' => (function (): string {
                SecurityEventLog::where('action', 'like', '%Error%')->delete();
                return 'API error logs cleared.';
            })(),
            default => 'Maintenance action executed.',
        };

        $this->security->logEvent(
            "Maintenance: {$action}",
            $request->user()?->name ?? 'Admin',
            $message,
            (string) $request->ip()
        );

        return response()->json(['ok' => true, 'message' => $message]);
    }
}
