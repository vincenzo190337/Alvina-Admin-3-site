<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FinancialTransaction;
use App\Services\AccountingService;
use App\Services\EncryptionService;
use App\Services\FinanceSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;

class FinanceController extends Controller
{
    public function __construct(
        private readonly AccountingService $accounting,
        private readonly EncryptionService $encryption
    ) {
    }

    public function state(): JsonResponse
    {
        return response()->json(array_merge(
            ['ok' => true],
            FinanceSerializer::fullBootstrapPayload($this->encryption)
        ));
    }

    public function summary(Request $request): JsonResponse
    {
        $division = (string) $request->input('division', 'All');
        $query = FinancialTransaction::query()->where('status', '!=', 'Reversed');
        if ($division !== 'All') {
            $query->where('division', $division);
        }

        $income = round((float) (clone $query)->whereIn('type', ['Income', 'Sales Payment', 'COD Settlement'])->sum('net_amount'), 2);
        $expense = round((float) (clone $query)->whereIn('type', ['Expense', 'Purchase Payment'])->sum('net_amount'), 2);
        $refund = round((float) (clone $query)->where('type', 'Refund')->sum('net_amount'), 2);

        return response()->json([
            'ok' => true,
            'division' => $division,
            'totalIncome' => $income,
            'totalExpenses' => $expense,
            'totalRefunds' => $refund,
            'netProfit' => round($income - $expense - $refund, 2),
            'recentTransactions' => FinancialTransaction::latest('transacted_at')
                ->limit(25)
                ->get()
                ->map(fn (FinancialTransaction $t) => FinanceSerializer::financialTransactionToFrontend($t))
                ->values(),
        ]);
    }

    public function storeTransaction(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'string', 'in:Income,Expense,Refund,Transfer,Settlement,Sales Payment,Purchase Payment,Cash,Bank,Mobile Banking,Account Transfer,COD Settlement'],
            'division' => ['required', 'string', 'in:All,Dress,Skincare,Beauty Parlour'],
            'category' => ['required', 'string', 'max:100'],
            'payment_method' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'numeric', 'min:0'],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $fee = round((float) ($data['fee'] ?? 0), 2);
        $amount = round((float) $data['amount'], 2);

        $tx = FinancialTransaction::create([
            'frontend_id' => 'fin-tx-' . strtolower(Str::random(10)),
            'reference_no' => 'TXN-' . strtoupper(Str::random(10)),
            'type' => $data['type'],
            'division' => $data['division'],
            'party_name' => $data['category'],
            'category' => $data['category'],
            'payment_method' => $data['payment_method'],
            'amount' => $amount,
            'fee' => $fee,
            'net_amount' => round($amount - $fee, 2),
            'status' => 'Completed',
            'notes' => $data['notes'] ?? null,
            'created_by' => $request->user()?->name ?? 'Admin',
            'transacted_at' => now(),
        ]);

        return response()->json([
            'ok' => true,
            'id' => $tx->id,
            'transaction' => FinanceSerializer::financialTransactionToFrontend($tx),
        ], 201);
    }

    public function transfer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'fromAccountId' => ['nullable', 'string', 'max:80'],
            'toAccountId' => ['nullable', 'string', 'max:80'],
            'from_account' => ['nullable', 'string', 'max:80'],
            'to_account' => ['nullable', 'string', 'max:80'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'fee' => ['nullable', 'numeric', 'min:0'],
            'date' => ['nullable', 'date'],
            'referenceNo' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $result = $this->accounting->executeAccountTransfer($data, $request->user()?->name ?? 'Admin');

            return response()->json($result, 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveBankAccounts(Request $request): JsonResponse
    {
        $items = $request->input('bankMfsAccounts');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'bankMfsAccounts array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'bankMfsAccounts' => $this->accounting->syncBankMfsAccounts($items),
        ]);
    }

    public function saveExpenses(Request $request): JsonResponse
    {
        $items = $request->input('expenses');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'expenses array is required.'], 422);
        }

        $actor = $request->user()?->name ?? 'Admin';
        $expenses = $this->accounting->syncExpenses($items, $actor);
        $snapshot = FinanceSerializer::fullBootstrapPayload($this->encryption);

        return response()->json([
            'ok' => true,
            'expenses' => $expenses,
            'bankMfsAccounts' => $snapshot['bankMfsAccounts'],
            'financialTransactions' => $snapshot['financialTransactions'],
        ]);
    }

    public function saveTransactions(Request $request): JsonResponse
    {
        $items = $request->input('financialTransactions');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financialTransactions array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financialTransactions' => $this->accounting->syncFinancialTransactions($items),
        ]);
    }

    public function saveIncomeEntries(Request $request): JsonResponse
    {
        $items = $request->input('financeIncomeEntries');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financeIncomeEntries array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financeIncomeEntries' => $this->accounting->syncIncomeEntries($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveCategories(Request $request): JsonResponse
    {
        $items = $request->input('financeCategories');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financeCategories array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financeCategories' => $this->accounting->syncCategories($items),
        ]);
    }

    public function savePayables(Request $request): JsonResponse
    {
        $items = $request->input('financePayables');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financePayables array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financePayables' => $this->accounting->syncPayablesOrReceivables('payable', $items),
        ]);
    }

    public function saveReceivables(Request $request): JsonResponse
    {
        $items = $request->input('financeReceivables');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financeReceivables array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financeReceivables' => $this->accounting->syncPayablesOrReceivables('receivable', $items),
        ]);
    }

    public function saveAdvances(Request $request): JsonResponse
    {
        $items = $request->input('financeAdvances');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financeAdvances array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financeAdvances' => $this->accounting->syncAdvances($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveCashMovements(Request $request): JsonResponse
    {
        $items = $request->input('financeCashMovements');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financeCashMovements array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financeCashMovements' => $this->accounting->syncCashMovements($items, $request->user()?->name ?? 'Admin'),
        ]);
    }

    public function saveReconciliations(Request $request): JsonResponse
    {
        $actor = $request->user()?->name ?? 'Admin';
        $payload = ['ok' => true];

        if (is_array($request->input('financeReconBatches'))) {
            $payload['financeReconBatches'] = $this->accounting->syncReconBatches($request->input('financeReconBatches'), $actor);
        }
        if (is_array($request->input('reconciliations'))) {
            $payload['reconciliations'] = $this->accounting->syncLegacyReconciliations($request->input('reconciliations'), $actor);
        }

        return response()->json($payload);
    }

    public function saveChartOfAccounts(Request $request): JsonResponse
    {
        $items = $request->input('chartOfAccounts');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'chartOfAccounts array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'chartOfAccounts' => $this->accounting->syncChartOfAccounts($items),
        ]);
    }

    public function saveJournalEntries(Request $request): JsonResponse
    {
        $items = $request->input('journalEntries');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'journalEntries array is required.'], 422);
        }

        try {
            return response()->json([
                'ok' => true,
                'journalEntries' => $this->accounting->syncJournalEntries($items, $request->user()?->name ?? 'Admin'),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveTaxRules(Request $request): JsonResponse
    {
        $items = $request->input('taxRules');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'taxRules array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'taxRules' => $this->accounting->syncTaxRules($items),
        ]);
    }

    public function saveTaxRecords(Request $request): JsonResponse
    {
        $items = $request->input('taxRecords');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'taxRecords array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'taxRecords' => $this->accounting->syncTaxRecords($items),
        ]);
    }

    public function saveBudgets(Request $request): JsonResponse
    {
        $items = $request->input('financeBudgets');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'financeBudgets array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'financeBudgets' => $this->accounting->syncBudgets($items),
        ]);
    }

    public function applyPatchCollection(array $payload, string $actor = 'Admin'): void
    {
        if (is_array($payload['bankMfsAccounts'] ?? null)) {
            $this->accounting->syncBankMfsAccounts($payload['bankMfsAccounts']);
        }
        if (is_array($payload['paymentMethods'] ?? null)) {
            $this->accounting->syncPaymentMethods($payload['paymentMethods'], $actor);
        }
        if (is_array($payload['expenses'] ?? null)) {
            $this->accounting->syncExpenses($payload['expenses'], $actor);
        }
        if (is_array($payload['financialTransactions'] ?? null)) {
            $this->accounting->syncFinancialTransactions($payload['financialTransactions']);
        }
        if (is_array($payload['financeIncomeEntries'] ?? null)) {
            $this->accounting->syncIncomeEntries($payload['financeIncomeEntries'], $actor);
        }
        if (is_array($payload['financeCategories'] ?? null)) {
            $this->accounting->syncCategories($payload['financeCategories']);
        }
        if (is_array($payload['financePayables'] ?? null)) {
            $this->accounting->syncPayablesOrReceivables('payable', $payload['financePayables']);
        }
        if (is_array($payload['financeReceivables'] ?? null)) {
            $this->accounting->syncPayablesOrReceivables('receivable', $payload['financeReceivables']);
        }
        if (is_array($payload['financeAdvances'] ?? null)) {
            $this->accounting->syncAdvances($payload['financeAdvances'], $actor);
        }
        if (is_array($payload['financeCashMovements'] ?? null)) {
            $this->accounting->syncCashMovements($payload['financeCashMovements'], $actor);
        }
        if (is_array($payload['financeReconBatches'] ?? null)) {
            $this->accounting->syncReconBatches($payload['financeReconBatches'], $actor);
        }
        if (is_array($payload['reconciliations'] ?? null)) {
            $this->accounting->syncLegacyReconciliations($payload['reconciliations'], $actor);
        }
        if (is_array($payload['chartOfAccounts'] ?? null)) {
            $this->accounting->syncChartOfAccounts($payload['chartOfAccounts']);
        }
        if (is_array($payload['journalEntries'] ?? null)) {
            $this->accounting->syncJournalEntries($payload['journalEntries'], $actor);
        }
        if (is_array($payload['taxRules'] ?? null)) {
            $this->accounting->syncTaxRules($payload['taxRules']);
        }
        if (is_array($payload['taxRecords'] ?? null)) {
            $this->accounting->syncTaxRecords($payload['taxRecords']);
        }
        if (is_array($payload['financeBudgets'] ?? null)) {
            $this->accounting->syncBudgets($payload['financeBudgets']);
        }
    }
}
