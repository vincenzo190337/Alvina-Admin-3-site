<?php

namespace App\Http\Middleware;

use App\Services\FeatureFlagService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckModuleEnabled
{
    public function __construct(private readonly FeatureFlagService $features)
    {
    }

    public function handle(Request $request, Closure $next, string $moduleKey): Response
    {
        if (! $this->features->isEnabled($moduleKey)) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'error' => "Module '{$moduleKey}' is currently disabled in Settings.",
                    'module' => $moduleKey,
                ], 403);
            }

            return redirect()->route('admin.dashboard')
                ->with('warning', 'This optional module is currently disabled. Enable it from Settings.');
        }

        return $next($request);
    }
}
