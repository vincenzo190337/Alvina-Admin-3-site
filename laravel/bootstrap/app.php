<?php

use App\Http\Middleware\AuthenticateApiV1Token;
use App\Http\Middleware\CheckAdminPermission;
use App\Http\Middleware\EnforceMaintenanceMode;
use App\Http\Middleware\FounderOnlyMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'permission' => CheckAdminPermission::class,
            'founder.only' => FounderOnlyMiddleware::class,
            'maintenance.guard' => EnforceMaintenanceMode::class,
            'api.v1.token' => AuthenticateApiV1Token::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(function ($request, Throwable $e) {
            return $request->is('api/*') || $request->expectsJson();
        });
    })
    ->create();
