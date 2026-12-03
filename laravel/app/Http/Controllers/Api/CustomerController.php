<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Customer::query()->latest();
        if ($request->filled('segment')) {
            $query->where('segment', (string) $request->input('segment'));
        }
        if ($request->filled('risk_level')) {
            $query->where('risk_level', (string) $request->input('risk_level'));
        }

        return response()->json($query->paginate(30));
    }

    public function toggleBlock(Request $request, Customer $customer): JsonResponse
    {
        $customer->update([
            'is_blacklisted' => $request->boolean('blocked', ! $customer->is_blacklisted),
            'risk_level' => $request->boolean('blocked', ! $customer->is_blacklisted) ? 'Critical' : 'Low',
        ]);

        return response()->json(['ok' => true, 'customer' => $customer->fresh()]);
    }
}
