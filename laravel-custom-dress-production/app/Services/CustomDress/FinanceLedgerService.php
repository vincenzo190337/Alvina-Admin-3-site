<?php

namespace App\Services\CustomDress;

use App\Models\CustomDress\CustomDressProductionAssignment;
use App\Models\CustomDress\CustomDressTailorAssignment;
use App\Models\CustomDress\Karigor;
use App\Models\CustomDress\KarigorPayment;
use App\Models\CustomDress\Tailor;
use App\Models\CustomDress\TailorPayment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class FinanceLedgerService
{
    public function recordKarigorPayment(int $karigorId, array $payload, ?int $userId = null): KarigorPayment
    {
        return DB::transaction(function () use ($karigorId, $payload, $userId) {
            $karigor = Karigor::lockForUpdate()->findOrFail($karigorId);

            if (!empty($payload['idempotency_key'])) {
                $existing = KarigorPayment::where('idempotency_key', $payload['idempotency_key'])->first();
                if ($existing) {
                    return $existing;
                }
            }

            $earned = (float) CustomDressProductionAssignment::where('karigor_id', $karigor->id)
                ->where('status', '!=', 'Cancelled')
                ->sum('payable_earned');
            $paid = (float) KarigorPayment::where('karigor_id', $karigor->id)->sum('amount');
            $due = max(0, $earned - $paid);
            $amount = (float) $payload['amount'];

            if ($amount <= 0) {
                throw ValidationException::withMessages(['amount' => 'Payment amount must be greater than zero.']);
            }
            if ($amount > $due + 0.01) {
                throw ValidationException::withMessages([
                    'amount' => "Payment exceeds Karigor payable balance (Due: BDT {$due}).",
                ]);
            }

            $code = 'KPAY-' . now()->format('Ymd') . '-' . str_pad((string) (KarigorPayment::count() + 1), 4, '0', STR_PAD_LEFT);

            // Hook into existing ALVINA Finance Expense table if present
            $expenseId = null;
            if (class_exists(\App\Models\Expense::class)) {
                $expense = \App\Models\Expense::create([
                    'category' => 'Custom Dress Karigor Payment',
                    'amount' => $amount,
                    'date' => now()->toDateString(),
                    'payment_method' => $payload['payment_method'],
                    'bank_mfs_account_id' => $payload['bank_mfs_account_id'] ?? null,
                    'description' => "Karigor payout ({$karigor->name} · {$karigor->karigor_code}) [{$code}]",
                    'created_by' => $userId,
                ]);
                $expenseId = $expense->id;
            }

            return KarigorPayment::create([
                'payment_code' => $code,
                'karigor_id' => $karigor->id,
                'payment_date' => now(),
                'pieces_covered' => (int) ($payload['pieces_covered'] ?? 0),
                'amount' => $amount,
                'payment_method' => $payload['payment_method'],
                'bank_mfs_account_id' => $payload['bank_mfs_account_id'] ?? null,
                'reference_no' => $payload['reference_no'] ?? null,
                'idempotency_key' => $payload['idempotency_key'] ?? null,
                'finance_expense_id' => $expenseId,
                'notes' => $payload['notes'] ?? null,
                'paid_by' => $userId,
            ]);
        });
    }

    public function recordTailorPayment(int $tailorId, array $payload, ?int $userId = null): TailorPayment
    {
        return DB::transaction(function () use ($tailorId, $payload, $userId) {
            $tailor = Tailor::lockForUpdate()->findOrFail($tailorId);

            if (!empty($payload['idempotency_key'])) {
                $existing = TailorPayment::where('idempotency_key', $payload['idempotency_key'])->first();
                if ($existing) {
                    return $existing;
                }
            }

            $earned = (float) CustomDressTailorAssignment::where('tailor_id', $tailor->id)
                ->where('status', '!=', 'Cancelled')
                ->sum('payable_earned');
            $paid = (float) TailorPayment::where('tailor_id', $tailor->id)->sum('amount');
            $due = max(0, $earned - $paid);
            $amount = (float) $payload['amount'];

            if ($amount <= 0) {
                throw ValidationException::withMessages(['amount' => 'Payment amount must be greater than zero.']);
            }
            if ($amount > $due + 0.01) {
                throw ValidationException::withMessages([
                    'amount' => "Payment exceeds Tailor payable balance (Due: BDT {$due}).",
                ]);
            }

            $code = 'TPAY-' . now()->format('Ymd') . '-' . str_pad((string) (TailorPayment::count() + 1), 4, '0', STR_PAD_LEFT);

            $expenseId = null;
            if (class_exists(\App\Models\Expense::class)) {
                $expense = \App\Models\Expense::create([
                    'category' => 'Custom Dress Tailor Payment',
                    'amount' => $amount,
                    'date' => now()->toDateString(),
                    'payment_method' => $payload['payment_method'],
                    'bank_mfs_account_id' => $payload['bank_mfs_account_id'] ?? null,
                    'description' => "Tailor payout ({$tailor->name} · {$tailor->tailor_code}) [{$code}]",
                    'created_by' => $userId,
                ]);
                $expenseId = $expense->id;
            }

            return TailorPayment::create([
                'payment_code' => $code,
                'tailor_id' => $tailor->id,
                'payment_date' => now(),
                'pieces_covered' => (int) ($payload['pieces_covered'] ?? 0),
                'amount' => $amount,
                'payment_method' => $payload['payment_method'],
                'bank_mfs_account_id' => $payload['bank_mfs_account_id'] ?? null,
                'reference_no' => $payload['reference_no'] ?? null,
                'idempotency_key' => $payload['idempotency_key'] ?? null,
                'finance_expense_id' => $expenseId,
                'notes' => $payload['notes'] ?? null,
                'paid_by' => $userId,
            ]);
        });
    }
}
