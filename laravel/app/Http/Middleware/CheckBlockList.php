<?php

namespace App\Http\Middleware;

use App\Services\OrderWorkflowService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckBlockList
{
    public function __construct(private readonly OrderWorkflowService $orders)
    {
    }

    public function handle(Request $request, Closure $next): Response
    {
        $phone = $request->input('phone') ?: $request->input('customer_phone');
        $email = $request->input('email') ?: $request->input('customer_email');
        $blocked = $this->orders->isBlocked(
            is_string($phone) ? trim($phone) : null,
            is_string($email) ? trim($email) : null,
            $request->ip()
        );

        if ($blocked) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'error' => 'Access restricted by store policy.',
                ], 403);
            }

            return back()->withErrors([
                'blocked' => 'Unable to process request due to account restrictions.',
            ]);
        }

        return $next($request);
    }
}
