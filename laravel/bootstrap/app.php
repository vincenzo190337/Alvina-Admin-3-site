<?php

use App\Http\Middleware\AdminSessionGuard;
use App\Http\Middleware\AuthenticateApiV1Token;
use App\Http\Middleware\CheckAdminPermission;
use App\Http\Middleware\CheckBlockList;
use App\Http\Middleware\CheckModuleEnabled;
use App\Http\Middleware\EnforceMaintenanceMode;
use App\Http\Middleware\FounderOnlyMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Support\Facades\Route;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
        then: function (): void {
            Route::middleware('web')
                ->group(base_path('routes/auth.php'));

            Route::middleware('api')
                ->prefix('api/v1')
                ->group(base_path('routes/api-v1.php'));

            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/api-erp.php'));

            Route::middleware('web')
                ->prefix('admin')
                ->as('admin.')
                ->group(function (): void {
                    require base_path('routes/admin.php');
                    foreach (glob(base_path('routes/admin/*.php')) ?: [] as $adminRouteFile) {
                        require $adminRouteFile;
                    }
                });
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        $middleware->redirectGuestsTo(function ($request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return null;
            }
            if ($request->is('admin') || $request->is('admin/*')) {
                return route('admin.login');
            }

            return route('customer.login');
        });

        $middleware->alias([
            'admin.guard' => AdminSessionGuard::class,
            'permission' => CheckAdminPermission::class,
            'founder.only' => FounderOnlyMiddleware::class,
            'maintenance.guard' => EnforceMaintenanceMode::class,
            'api.v1.token' => AuthenticateApiV1Token::class,
            'blocklist.check' => CheckBlockList::class,
            'module.enabled' => CheckModuleEnabled::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(function ($request, Throwable $e) {
            return $request->is('api/*') || $request->expectsJson();
        });
    })
    ->create();
