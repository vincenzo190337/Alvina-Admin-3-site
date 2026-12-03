<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FinanceController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $division = (string) $request->input('division', 'All');
        $query = DB::table('financial_transactions');
        if ($division !== 'All') {
            $query->where('division', $division);
        }

        $income = (float) (clone $query)->where('type', 'Income')->sum('net_amount');
        $expense = (float) (clone $query)->where('type', 'Expense')->sum('net_amount');
        $refund = (float) (clone $query)->where('type', 'Refund')->sum('net_amount');

        return response()->json([
            'division' => $division,
            'totalIncome' => $income,
            'totalExpenses' => $expense,
            'totalRefunds' => $refund,
            'netProfit' => $income - $expense - $refund,
            'recentTransactions' => DB::table('financial_transactions')->orderByDesc('transacted_at')->limit(25)->get(),
        ]);
    }

    public function storeTransaction(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'string', 'in:Income,Expense,Refund,Transfer,Settlement'],
            'division' => ['required', 'string', 'in:All,Dress,Skincare,Beauty Parlour'],
            'category' => ['required', 'string', 'max:100'],
            'payment_method' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'numeric', 'min:0'],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $fee = (float) ($data['fee'] ?? 0);
        $id = DB::table('financial_transactions')->insertGetId([
            'reference_no' => 'TXN-' . strtoupper(Str::random(10)),
            'type' => $data['type'],
            'division' => $data['division'],
            'category' => $data['category'],
            'payment_method' => $data['payment_method'],
            'amount' => $data['amount'],
            'fee' => $fee,
            'net_amount' => (float) $data['amount'] - $fee,
            'status' => 'Completed',
            'notes' => $data['notes'] ?? null,
            'created_by' => $request->user()?->name ?? 'Admin',
            'transacted_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['ok' => true, 'id' => $id], 201);
    }
}
