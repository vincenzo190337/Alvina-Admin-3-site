<?php

namespace App\Services;

use App\Models\Account;
use App\Models\BankMfsAccount;
use App\Models\CashMovement;
use App\Models\Expense;
use App\Models\FinanceAccountTransfer;
use App\Models\FinanceAdvance;
use App\Models\FinanceBudget;
use App\Models\FinanceCategory;
use App\Models\FinanceIncomeEntry;
use App\Models\FinanceReconciliation;
use App\Models\FinancialTransaction;
use App\Models\JournalEntry;
use App\Models\JournalEntryLine;
use App\Models\Order;
use App\Models\PayableReceivable;
use App\Models\PaymentMethodConfig;
use App\Models\SystemSetting;
use App\Models\TaxRecord;
use App\Models\TaxRule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class AccountingService
{
    public function __construct(
        private readonly ?EncryptionService $encryption = null
    ) {
    }

    public function postJournalEntry(
        string $description,
        array $lines,
        string $division = 'All',
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $entryDate = null,
        string $createdBy = 'Admin',
        ?string $sourceRefId = null,
        ?string $reference = null
    ): JournalEntry {
        $totalDebit = 0.0;
        $totalCredit = 0.0;

        foreach ($lines as $line) {
            $totalDebit = round($totalDebit + (float) ($line['debit'] ?? 0), 2);
            $totalCredit = round($totalCredit + (float) ($line['credit'] ?? 0), 2);
        }

        if (abs($totalDebit - $totalCredit) > 0.01 || $totalDebit <= 0) {
            throw new RuntimeException('Journal entry debits and credits must balance and exceed zero.');
        }

        return DB::transaction(function () use (
            $description,
            $lines,
            $division,
            $referenceType,
            $referenceId,
            $entryDate,
            $createdBy,
            $sourceRefId,
            $reference,
            $totalDebit,
            $totalCredit
        ): JournalEntry {
            if ($sourceRefId) {
                $existing = JournalEntry::where('source_ref_id', $sourceRefId)
                    ->where('status', '!=', 'Reversed')
                    ->first();
                if ($existing) {
                    return $existing->load('lines.account');
                }
            }

            $entry = JournalEntry::create([
                'frontend_id' => 'je-' . strtolower(Str::random(10)),
                'entry_no' => 'JRN-' . now()->format('ymd') . '-' . strtoupper(Str::random(5)),
                'entry_date' => $entryDate ?? now()->toDateString(),
                'reference' => $reference,
                'source_ref_id' => $sourceRefId,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'division' => $division,
                'description' => $description,
                'status' => 'Posted',
                'total_debit' => $totalDebit,
                'total_credit' => $totalCredit,
                'created_by' => $createdBy,
                'posted_at' => now(),
            ]);

            foreach ($lines as $line) {
                $account = null;
                if (! empty($line['account_id']) && is_numeric($line['account_id'])) {
                    $account = Account::lockForUpdate()->find((int) $line['account_id']);
                }
                if (! $account && ! empty($line['account_ref'])) {
                    $account = Account::lockForUpdate()->where('frontend_id', $line['account_ref'])->first();
                }
                if (! $account && ! empty($line['account_code'])) {
                    $account = Account::lockForUpdate()->where('code', $line['account_code'])->first();
                }

                $debit = round((float) ($line['debit'] ?? 0), 2);
                $credit = round((float) ($line['credit'] ?? 0), 2);

                if ($account) {
                    JournalEntryLine::create([
                        'frontend_id' => $line['id'] ?? ('jl-' . strtolower(Str::random(8))),
                        'journal_entry_id' => $entry->id,
                        'account_id' => $account->id,
                        'account_ref' => $account->frontend_id,
                        'account_code' => $account->code,
                        'account_name' => $account->name,
                        'debit' => $debit,
                        'credit' => $credit,
                        'memo' => $line['memo'] ?? null,
                    ]);

                    $delta = in_array($account->type, ['Asset', 'Expense'], true)
                        ? round($debit - $credit, 2)
                        : round($credit - $debit, 2);
                    $account->update([
                        'current_balance' => round((float) $account->current_balance + $delta, 2),
                    ]);
                }
            }

            return $entry->load('lines.account');
        });
    }

    public function executeAccountTransfer(array $payload, string $actor = 'Admin'): array
    {
        $fromRef = (string) ($payload['fromAccountId'] ?? $payload['from_account'] ?? '');
        $toRef = (string) ($payload['toAccountId'] ?? $payload['to_account'] ?? '');
        $amount = round((float) ($payload['amount'] ?? 0), 2);
        $fee = round(max(0.0, (float) ($payload['fee'] ?? 0)), 2);
        $date = (string) ($payload['date'] ?? now()->toDateString());
        $referenceNo = isset($payload['referenceNo']) ? trim((string) $payload['referenceNo']) : null;
        $notes = isset($payload['notes']) ? trim((string) $payload['notes']) : null;

        if ($fromRef === '' || $toRef === '' || $fromRef === $toRef || $amount <= 0) {
            throw new RuntimeException('Choose two distinct accounts and enter a positive transfer amount.');
        }

        return DB::transaction(function () use ($fromRef, $toRef, $amount, $fee, $date, $referenceNo, $notes, $actor): array {
            $from = BankMfsAccount::lockForUpdate()
                ->where('frontend_id', $fromRef)
                ->when(is_numeric($fromRef), fn ($q) => $q->orWhere('id', (int) $fromRef))
                ->firstOrFail();

            $to = BankMfsAccount::lockForUpdate()
                ->where('frontend_id', $toRef)
                ->when(is_numeric($toRef), fn ($q) => $q->orWhere('id', (int) $toRef))
                ->firstOrFail();

            $totalDeduction = round($amount + $fee, 2);
            if ((float) $from->current_balance < $totalDeduction) {
                throw new RuntimeException('Insufficient balance in source account (' . $from->account_name . ').');
            }

            $from->update(['current_balance' => round((float) $from->current_balance - $totalDeduction, 2)]);
            $to->update(['current_balance' => round((float) $to->current_balance + $amount, 2)]);

            $transferCode = 'TRF-' . now()->format('ymd') . '-' . strtoupper(Str::random(4));
            $transfer = FinanceAccountTransfer::create([
                'frontend_id' => 'trf-' . strtolower(Str::random(10)),
                'transfer_code' => $transferCode,
                'transfer_date' => $date,
                'from_account_id' => $from->id,
                'from_account_ref' => $from->frontend_id ?: ('bank-' . $from->id),
                'from_account_name' => $from->account_name,
                'to_account_id' => $to->id,
                'to_account_ref' => $to->frontend_id ?: ('bank-' . $to->id),
                'to_account_name' => $to->account_name,
                'amount' => $amount,
                'fee' => $fee,
                'reference_no' => $referenceNo,
                'notes' => $notes,
                'created_by' => $actor,
            ]);

            $tx = FinancialTransaction::create([
                'frontend_id' => 'fin-tx-' . strtolower(Str::random(10)),
                'reference_no' => $transferCode,
                'type' => 'Account Transfer',
                'division' => 'All',
                'party_name' => $from->account_name . ' -> ' . $to->account_name,
                'reference_type' => 'Transfer',
                'reference_id' => $transfer->frontend_id,
                'reference_number' => $referenceNo ?: $transferCode,
                'category' => 'Account Transfer',
                'payment_method' => $from->provider,
                'account_ref' => $from->frontend_id,
                'account_name' => $from->account_name,
                'from_account_id' => $from->id,
                'to_account_id' => $to->id,
                'amount' => $amount,
                'fee' => $fee,
                'net_amount' => $amount,
                'status' => 'Completed',
                'notes' => $notes ?: ('Transfer from ' . $from->account_name . ' to ' . $to->account_name),
                'created_by' => $actor,
                'transacted_at' => $date . ' ' . now()->format('H:i:s'),
            ]);

            if ($from->provider === 'Cash' || $to->provider === 'Cash') {
                $isDeposit = $from->provider === 'Cash' && $to->provider !== 'Cash';
                CashMovement::create([
                    'frontend_id' => 'cash-' . strtolower(Str::random(10)),
                    'reference_no' => $transferCode,
                    'bank_mfs_account_id' => $isDeposit ? $to->id : $from->id,
                    'bank_account_ref' => $isDeposit ? $to->frontend_id : $from->frontend_id,
                    'direction' => $isDeposit ? 'Out' : 'In',
                    'movement_type' => $isDeposit ? 'Bank Deposit' : 'Bank Withdrawal',
                    'business_category' => 'All',
                    'category' => 'Internal Transfer',
                    'amount' => $amount,
                    'counterparty' => $isDeposit ? $to->account_name : $from->account_name,
                    'notes' => $notes ?: ($from->account_name . ' -> ' . $to->account_name),
                    'actor_name' => $actor,
                    'occurred_at' => now(),
                ]);
            }

            $snapshot = FinanceSerializer::fullBootstrapPayload($this->encryption);

            return [
                'ok' => true,
                'transfer' => FinanceSerializer::transferToFrontend($transfer),
                'transaction' => FinanceSerializer::financialTransactionToFrontend($tx),
                'bankMfsAccounts' => $snapshot['bankMfsAccounts'],
                'financeAccountTransfers' => $snapshot['financeAccountTransfers'],
                'financialTransactions' => $snapshot['financialTransactions'],
                'financeCashMovements' => $snapshot['financeCashMovements'],
            ];
        });
    }

    public function recordVerifiedOrderPayment(
        Order $order,
        float $amount,
        string $method,
        ?string $trxId = null,
        string $actor = 'System',
        ?string $targetAccountRef = null
    ): void {
        if ($amount <= 0) {
            return;
        }

        $idempotencyRef = 'ORD-VER-' . $order->id . '-' . ($trxId ?: 'BASE');
        if (FinancialTransaction::where('reference_no', $idempotencyRef)->exists()) {
            return;
        }

        $account = $this->resolveBankAccountByMethodOrRef($method, $targetAccountRef);
        if ($account) {
            $lockedAcc = BankMfsAccount::lockForUpdate()->find($account->id);
            if ($lockedAcc) {
                $lockedAcc->update([
                    'current_balance' => round((float) $lockedAcc->current_balance + $amount, 2),
                ]);
                $account = $lockedAcc;
            }
        }

        FinancialTransaction::create([
            'frontend_id' => 'fin-tx-' . strtolower(Str::random(10)),
            'reference_no' => $idempotencyRef,
            'type' => 'Sales Payment',
            'division' => $order->division ?: 'All',
            'party_name' => $order->customer_name,
            'party_phone' => $order->customer_phone,
            'reference_type' => 'Order',
            'reference_id' => (string) $order->id,
            'order_id' => $order->order_number,
            'reference_number' => $order->order_number,
            'category' => 'Order Payment Verified',
            'payment_method' => $method,
            'account_ref' => $account?->frontend_id,
            'account_name' => $account?->account_name,
            'to_account_id' => $account?->id,
            'amount' => round($amount, 2),
            'fee' => 0,
            'net_amount' => round($amount, 2),
            'status' => 'Completed',
            'trx_id' => $trxId,
            'notes' => 'Verified payment for Order #' . $order->order_number,
            'created_by' => $actor,
            'transacted_at' => now(),
        ]);

        if ($account && $account->provider === 'Cash') {
            CashMovement::create([
                'frontend_id' => 'cash-' . strtolower(Str::random(10)),
                'reference_no' => $idempotencyRef,
                'bank_mfs_account_id' => $account->id,
                'bank_account_ref' => $account->frontend_id,
                'direction' => 'In',
                'movement_type' => 'Cash In',
                'business_category' => $order->division ?: 'All',
                'category' => 'Order Payment',
                'amount' => round($amount, 2),
                'counterparty' => $order->customer_name,
                'notes' => 'Cash received for Order #' . $order->order_number,
                'actor_name' => $actor,
                'occurred_at' => now(),
            ]);
        }
    }

    public function recordOrderRefund(Order $order, float $amount, string $method, string $actor = 'Admin', ?string $reason = null): void
    {
        if ($amount <= 0) {
            return;
        }

        $refNo = 'ORD-RFND-' . $order->id . '-' . strtoupper(Str::random(4));
        $account = $this->resolveBankAccountByMethodOrRef($method, null);
        if ($account) {
            $lockedAcc = BankMfsAccount::lockForUpdate()->find($account->id);
            if ($lockedAcc) {
                $lockedAcc->update([
                    'current_balance' => round(max(0.0, (float) $lockedAcc->current_balance - $amount), 2),
                ]);
                $account = $lockedAcc;
            }
        }

        FinancialTransaction::create([
            'frontend_id' => 'fin-tx-' . strtolower(Str::random(10)),
            'reference_no' => $refNo,
            'type' => 'Refund',
            'division' => $order->division ?: 'All',
            'party_name' => $order->customer_name,
            'party_phone' => $order->customer_phone,
            'reference_type' => 'Refund',
            'reference_id' => (string) $order->id,
            'order_id' => $order->order_number,
            'reference_number' => $order->order_number,
            'category' => 'Customer Refund',
            'payment_method' => $method,
            'account_ref' => $account?->frontend_id,
            'account_name' => $account?->account_name,
            'from_account_id' => $account?->id,
            'amount' => round($amount, 2),
            'fee' => 0,
            'net_amount' => round($amount, 2),
            'status' => 'Completed',
            'notes' => $reason ?: ('Refund processed for Order #' . $order->order_number),
            'created_by' => $actor,
            'transacted_at' => now(),
        ]);
    }

    public function syncExpenses(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];

            foreach ($items as $item) {
                $frontendId = isset($item['id']) && is_numeric($item['id']) ? (int) $item['id'] : null;
                $existing = $frontendId ? Expense::where('frontend_id', $frontendId)->orWhere('id', $frontendId)->first() : null;
                $prevApproval = $existing?->approval_status ?? 'Approved';
                $nextApproval = (string) ($item['approvalStatus'] ?? 'Approved');
                $amount = round((float) ($item['amount'] ?? 0), 2);
                $accountRef = $item['accountId'] ?? $existing?->account_ref;
                $method = (string) ($item['method'] ?? 'Cash');
                $receiptNo = (string) ($item['receiptNo'] ?? $existing?->expense_no ?? ('EXP-' . now()->format('ymd') . '-' . strtoupper(Str::random(5))));

                $expense = Expense::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['expense_no' => $receiptNo],
                    [
                        'frontend_id' => $frontendId ?: ($existing?->frontend_id ?? random_int(100000, 999999)),
                        'store_id' => $item['storeId'] ?? null,
                        'expense_no' => $receiptNo,
                        'division' => (string) ($item['businessCategory'] ?? 'All'),
                        'category' => (string) ($item['category'] ?? 'General'),
                        'category_id' => $item['categoryId'] ?? null,
                        'title' => (string) ($item['note'] ?? $item['paidTo'] ?? 'Expense'),
                        'vendor' => (string) ($item['paidTo'] ?? ''),
                        'amount' => $amount,
                        'payment_method' => $method,
                        'account_ref' => $accountRef,
                        'expense_date' => (string) ($item['date'] ?? now()->toDateString()),
                        'receipt_no' => $receiptNo,
                        'attachment_url' => $item['attachmentUrl'] ?? null,
                        'receipt_file_name' => $item['receiptFileName'] ?? null,
                        'receipt_data_url' => $item['receiptDataUrl'] ?? null,
                        'status' => (string) ($item['status'] ?? ($nextApproval === 'Approved' ? 'Paid' : 'Pending')),
                        'approval_status' => $nextApproval,
                        'notes' => $item['note'] ?? null,
                        'approved_by' => $item['approvedBy'] ?? ($nextApproval === 'Approved' ? $actor : null),
                        'approval_date' => $item['approvalDate'] ?? ($nextApproval === 'Approved' ? now()->toIso8601String() : null),
                        'rejection_reason' => $item['rejectionReason'] ?? null,
                        'created_by' => $item['createdBy'] ?? $actor,
                    ]
                );

                $seenIds[] = $expense->id;

                // Post treasury deduction once when an expense enters Approved + Paid state
                if ($nextApproval === 'Approved' && ($expense->status === 'Paid') && (! $existing || $prevApproval !== 'Approved')) {
                    $txRef = 'EXP-LED-' . $expense->id;
                    if (! FinancialTransaction::where('reference_no', $txRef)->exists() && $amount > 0) {
                        $acc = $this->resolveBankAccountByMethodOrRef($method, $accountRef);
                        if ($acc) {
                            $locked = BankMfsAccount::lockForUpdate()->find($acc->id);
                            if ($locked) {
                                $locked->update([
                                    'current_balance' => round((float) $locked->current_balance - $amount, 2),
                                ]);
                                $acc = $locked;
                            }
                        }

                        FinancialTransaction::create([
                            'frontend_id' => 'fin-tx-' . strtolower(Str::random(10)),
                            'reference_no' => $txRef,
                            'type' => 'Expense',
                            'division' => $expense->division ?: 'All',
                            'party_name' => $expense->vendor ?: $expense->title,
                            'reference_type' => 'Expense',
                            'reference_id' => (string) $expense->frontend_id,
                            'reference_number' => $expense->receipt_no ?: $expense->expense_no,
                            'category' => $expense->category,
                            'payment_method' => $method,
                            'account_ref' => $acc?->frontend_id ?? $accountRef,
                            'account_name' => $acc?->account_name,
                            'from_account_id' => $acc?->id,
                            'amount' => $amount,
                            'fee' => 0,
                            'net_amount' => $amount,
                            'status' => 'Completed',
                            'notes' => $expense->notes ?: $expense->title,
                            'created_by' => $expense->created_by ?: $actor,
                            'transacted_at' => ($expense->expense_date?->toDateString() ?? now()->toDateString()) . ' ' . now()->format('H:i:s'),
                        ]);
                    }
                }
            }

            Expense::whereNotIn('id', $seenIds)->delete();

            return Expense::latest('expense_date')->latest('id')->take(500)->get()
                ->map(fn (Expense $e) => FinanceSerializer::expenseToFrontend($e))
                ->values()
                ->all();
        });
    }

    public function syncBankMfsAccounts(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $idx => $item) {
                $fid = (string) ($item['id'] ?? ('bank-' . ($idx + 1)));
                $existing = BankMfsAccount::where('frontend_id', $fid)->first();
                $account = BankMfsAccount::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['frontend_id' => $fid],
                    [
                        'frontend_id' => $fid,
                        'store_id' => $item['storeId'] ?? null,
                        'kind' => (string) ($item['kind'] ?? 'MFS'),
                        'account_code' => $existing?->account_code ?? strtoupper(Str::slug($fid, '_')),
                        'account_name' => (string) ($item['accountTitle'] ?? $item['provider'] ?? 'Account'),
                        'provider' => (string) ($item['provider'] ?? 'Cash'),
                        'account_number' => (string) ($item['accountNumber'] ?? ''),
                        'branch_or_routing' => $item['branchOrType'] ?? null,
                        'branch_address' => $item['branchAddress'] ?? null,
                        'routing_number' => $item['routingNumber'] ?? null,
                        'swift_code' => $item['swiftCode'] ?? null,
                        'logo_url' => $item['logoUrl'] ?? null,
                        'instructions' => $item['instructions'] ?? null,
                        'show_on_website' => (bool) ($item['showOnWebsite'] ?? true),
                        'account_type' => ($item['kind'] ?? '') === 'Bank' ? 'Bank' : 'Asset',
                        'current_balance' => round((float) ($item['balance'] ?? 0), 2),
                        'is_active' => (($item['status'] ?? 'Active') === 'Active'),
                    ]
                );
                $seenIds[] = $account->id;
            }

            BankMfsAccount::whereNotIn('id', $seenIds)->delete();

            return BankMfsAccount::orderByDesc('is_default')->orderBy('id')->get()
                ->map(fn (BankMfsAccount $a) => FinanceSerializer::bankMfsToFrontend($a))
                ->values()
                ->all();
        });
    }

    public function syncPaymentMethods(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $idx => $item) {
                $fid = (string) ($item['id'] ?? ('pm-' . ($idx + 1)));
                $existing = PaymentMethodConfig::where('frontend_id', $fid)->first();

                $method = PaymentMethodConfig::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'name' => (string) ($item['name'] ?? 'Method'),
                        'type' => (string) ($item['type'] ?? 'Cash'),
                        'category' => (string) ($item['category'] ?? 'Other'),
                        'display_order' => (int) ($item['displayOrder'] ?? ($idx + 1)),
                        'enabled' => (bool) ($item['enabled'] ?? true),
                        'show_on_website_checkout' => (bool) ($item['showOnWebsiteCheckout'] ?? true),
                        'show_on_pos' => (bool) ($item['showOnPos'] ?? true),
                        'show_on_manual_order' => (bool) ($item['showOnManualOrder'] ?? true),
                        'linked_account_ref' => $item['linkedAccountId'] ?? null,
                        'account_number' => $item['accountNumber'] ?? null,
                        'account_title' => $item['accountTitle'] ?? null,
                        'instructions' => $item['instructions'] ?? null,
                        'fee_percent' => round((float) ($item['feePercent'] ?? 0), 2),
                        'sandbox_mode' => (bool) ($item['sandboxMode'] ?? ($existing?->sandbox_mode ?? true)),
                        'has_gateway_credentials' => $existing ? (bool) $existing->has_gateway_credentials : (bool) ($item['hasGatewayCredentials'] ?? false),
                        'masked_store_id' => $existing?->masked_store_id ?? ($item['maskedStoreId'] ?? null),
                        'masked_api_key' => $existing?->masked_api_key ?? ($item['maskedApiKey'] ?? null),
                        'last_test_status' => $existing?->last_test_status ?? ($item['lastTestStatus'] ?? 'Not Tested'),
                    ]
                );
                $seenIds[] = $method->id;
            }

            PaymentMethodConfig::whereNotIn('id', $seenIds)->delete();

            // Sync public website checkout account configuration cleanly
            $bkash = PaymentMethodConfig::where('frontend_id', 'pm-bkash')->orWhere('name', 'like', '%bKash%')->first();
            $nagad = PaymentMethodConfig::where('frontend_id', 'pm-nagad')->orWhere('name', 'like', '%Nagad%')->first();
            $rocket = PaymentMethodConfig::where('frontend_id', 'pm-rocket')->orWhere('name', 'like', '%Rocket%')->first();
            $cod = PaymentMethodConfig::where('frontend_id', 'pm-cod')->orWhere('name', 'like', '%Cash on Delivery%')->first();

            $existingPayCfg = SystemSetting::where('key', 'website_payment_config')->value('value') ?? [];
            $mergedPayCfg = array_merge(is_array($existingPayCfg) ? $existingPayCfg : [], [
                'bkashNumber' => $bkash?->account_number ?: ($existingPayCfg['bkashNumber'] ?? ''),
                'nagadNumber' => $nagad?->account_number ?: ($existingPayCfg['nagadNumber'] ?? ''),
                'rocketNumber' => $rocket?->account_number ?: ($existingPayCfg['rocketNumber'] ?? ''),
                'codEnabled' => $cod ? ($cod->enabled && $cod->show_on_website_checkout) : ($existingPayCfg['codEnabled'] ?? true),
                'bkashEnabled' => $bkash ? ($bkash->enabled && $bkash->show_on_website_checkout) : ($existingPayCfg['bkashEnabled'] ?? true),
                'nagadEnabled' => $nagad ? ($nagad->enabled && $nagad->show_on_website_checkout) : ($existingPayCfg['nagadEnabled'] ?? true),
                'rocketEnabled' => $rocket ? ($rocket->enabled && $rocket->show_on_website_checkout) : ($existingPayCfg['rocketEnabled'] ?? true),
            ]);

            SystemSetting::updateOrCreate(
                ['key' => 'website_payment_config'],
                ['section' => 'website', 'value' => $mergedPayCfg, 'updated_by' => $actor]
            );

            return FinanceSerializer::fullBootstrapPayload($this->encryption)['paymentMethods'];
        });
    }

    public function syncFinancialTransactions(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('fin-tx-' . strtolower(Str::random(8))));
                $refNo = (string) ($item['transactionCode'] ?? ('TXN-' . strtoupper(Str::random(7))));
                $existing = FinancialTransaction::where('frontend_id', $fid)
                    ->orWhere('reference_no', $refNo)
                    ->first();

                $tx = FinancialTransaction::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['reference_no' => $refNo],
                    [
                        'frontend_id' => $fid,
                        'reference_no' => $refNo,
                        'type' => (string) ($item['type'] ?? 'Income'),
                        'division' => (string) ($item['businessCategory'] ?? 'All'),
                        'party_name' => (string) ($item['partyName'] ?? 'Customer'),
                        'party_phone' => $item['partyPhone'] ?? null,
                        'reference_type' => $item['referenceType'] ?? null,
                        'reference_id' => isset($item['referenceId']) ? (string) $item['referenceId'] : null,
                        'order_id' => isset($item['orderId']) ? (string) $item['orderId'] : null,
                        'reference_number' => $item['referenceNumber'] ?? null,
                        'category' => (string) ($item['referenceType'] ?? $item['type'] ?? 'General'),
                        'payment_method' => (string) ($item['paymentMethod'] ?? 'Cash'),
                        'account_ref' => $item['accountId'] ?? null,
                        'account_name' => $item['accountName'] ?? null,
                        'amount' => round((float) ($item['amount'] ?? 0), 2),
                        'fee' => round((float) ($item['fee'] ?? 0), 2),
                        'net_amount' => round((float) ($item['netAmount'] ?? $item['amount'] ?? 0), 2),
                        'status' => (string) ($item['status'] ?? 'Completed'),
                        'trx_id' => $item['trxId'] ?? null,
                        'notes' => $item['notes'] ?? null,
                        'receipt_name' => $item['receiptName'] ?? null,
                        'receipt_url' => $item['receiptUrl'] ?? null,
                        'created_by' => (string) ($item['createdBy'] ?? 'Admin'),
                        'edited_by' => $item['editedBy'] ?? null,
                        'edited_at' => ! empty($item['editedAt']) ? $item['editedAt'] : null,
                        'reversed_at' => ! empty($item['reversedAt']) ? $item['reversedAt'] : null,
                        'reversed_by' => $item['reversedBy'] ?? null,
                        'transacted_at' => (string) ($item['date'] ?? now()->toDateString()) . ' ' . now()->format('H:i:s'),
                    ]
                );
                $seenIds[] = $tx->id;
            }

            FinancialTransaction::whereNotIn('id', $seenIds)->delete();

            return FinancialTransaction::latest('transacted_at')->latest('id')->take(800)->get()
                ->map(fn (FinancialTransaction $t) => FinanceSerializer::financialTransactionToFrontend($t))
                ->values()
                ->all();
        });
    }

    public function syncIncomeEntries(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('inc-' . strtolower(Str::random(8))));
                $code = (string) ($item['incomeCode'] ?? ('INC-' . strtoupper(Str::random(6))));
                $existing = FinanceIncomeEntry::where('frontend_id', $fid)
                    ->orWhere('income_code', $code)
                    ->first();

                $entry = FinanceIncomeEntry::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['frontend_id' => $fid],
                    [
                        'frontend_id' => $fid,
                        'income_code' => $code,
                        'income_date' => (string) ($item['date'] ?? now()->toDateString()),
                        'title' => (string) ($item['title'] ?? 'Income Entry'),
                        'category_id' => $item['categoryId'] ?? null,
                        'category_name' => (string) ($item['categoryName'] ?? 'Other Income'),
                        'business_category' => (string) ($item['businessCategory'] ?? 'All'),
                        'source_party' => (string) ($item['sourceParty'] ?? 'Walk-in'),
                        'payment_method' => (string) ($item['paymentMethod'] ?? 'Cash'),
                        'account_ref' => $item['accountId'] ?? null,
                        'amount' => round((float) ($item['amount'] ?? 0), 2),
                        'reference_no' => $item['referenceNo'] ?? null,
                        'attachment_name' => $item['attachmentName'] ?? null,
                        'attachment_url' => $item['attachmentUrl'] ?? null,
                        'notes' => $item['notes'] ?? null,
                        'created_by' => (string) ($item['createdBy'] ?? $actor),
                    ]
                );
                $seenIds[] = $entry->id;
            }

            FinanceIncomeEntry::whereNotIn('id', $seenIds)->delete();

            return FinanceIncomeEntry::latest('income_date')->latest('id')->take(400)->get()
                ->map(fn (FinanceIncomeEntry $i) => FinanceSerializer::incomeEntryToFrontend($i))
                ->values()
                ->all();
        });
    }

    public function syncCategories(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('fcat-' . strtolower(Str::random(8))));
                $cat = FinanceCategory::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'name' => (string) ($item['name'] ?? 'General'),
                        'kind' => (string) ($item['kind'] ?? 'Expense'),
                        'business_category' => (string) ($item['businessCategory'] ?? 'All'),
                        'description' => $item['description'] ?? null,
                        'is_default' => (bool) ($item['isDefault'] ?? false),
                        'status' => (string) ($item['status'] ?? 'Active'),
                    ]
                );
                $seenIds[] = $cat->id;
            }

            FinanceCategory::whereNotIn('id', $seenIds)->delete();

            return FinanceCategory::orderBy('kind')->orderBy('name')->get()
                ->map(fn (FinanceCategory $c) => FinanceSerializer::categoryToFrontend($c))
                ->values()
                ->all();
        });
    }

    public function syncPayablesOrReceivables(string $direction, array $items): array
    {
        return DB::transaction(function () use ($direction, $items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ($direction . '-' . strtolower(Str::random(8))));
                $refNo = (string) ($item['billNumber'] ?? $item['invoiceNumber'] ?? strtoupper(substr($direction, 0, 3)) . '-' . strtoupper(Str::random(6)));
                $existing = PayableReceivable::where('direction', $direction)
                    ->where(function ($q) use ($fid, $refNo): void {
                        $q->where('frontend_id', $fid)->orWhere('ref_no', $refNo);
                    })
                    ->first();

                $total = round((float) ($item['totalAmount'] ?? 0), 2);
                $paid = $direction === 'payable'
                    ? round((float) ($item['paidAmount'] ?? 0), 2)
                    : round((float) ($item['receivedAmount'] ?? 0), 2);

                $rec = PayableReceivable::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['ref_no' => $refNo],
                    [
                        'frontend_id' => $fid,
                        'ref_no' => $refNo,
                        'direction' => $direction,
                        'vendor_or_customer_type' => (string) ($item['vendorType'] ?? $item['customerType'] ?? ($direction === 'payable' ? 'Supplier' : 'Customer')),
                        'party_name' => (string) ($item['vendorName'] ?? $item['partyName'] ?? 'Party'),
                        'party_phone' => $item['vendorPhone'] ?? $item['partyPhone'] ?? null,
                        'business_category' => (string) ($item['businessCategory'] ?? 'All'),
                        'bill_or_invoice_date' => $item['billDate'] ?? $item['invoiceDate'] ?? now()->toDateString(),
                        'due_date' => $item['dueDate'] ?? now()->toDateString(),
                        'reference_type' => isset($item['linkedPurchaseId']) ? 'purchase' : (isset($item['linkedOrderId']) ? 'order' : null),
                        'reference_id' => $item['linkedPurchaseId'] ?? $item['linkedOrderId'] ?? null,
                        'linked_booking_id' => $item['linkedBookingId'] ?? null,
                        'attachment_name' => $item['invoiceAttachmentName'] ?? null,
                        'attachment_url' => $item['invoiceAttachmentUrl'] ?? null,
                        'total_amount' => $total,
                        'paid_amount' => $paid,
                        'status' => (string) ($item['status'] ?? ($paid >= $total && $total > 0 ? 'Paid' : ($paid > 0 ? 'Partial' : 'Unpaid'))),
                        'notes' => $item['notes'] ?? null,
                        'history' => $item['paymentHistory'] ?? $item['collectionHistory'] ?? [],
                    ]
                );
                $seenIds[] = $rec->id;
            }

            PayableReceivable::where('direction', $direction)->whereNotIn('id', $seenIds)->delete();

            return PayableReceivable::where('direction', $direction)->latest('id')->take(400)->get()
                ->map(fn (PayableReceivable $r) => $direction === 'payable'
                    ? FinanceSerializer::payableToFrontend($r)
                    : FinanceSerializer::receivableToFrontend($r))
                ->values()
                ->all();
        });
    }

    public function syncAdvances(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('adv-' . strtolower(Str::random(8))));
                $code = (string) ($item['advanceCode'] ?? ('ADV-' . strtoupper(Str::random(6))));
                $existing = FinanceAdvance::where('frontend_id', $fid)->orWhere('advance_code', $code)->first();

                $adv = FinanceAdvance::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['frontend_id' => $fid],
                    [
                        'frontend_id' => $fid,
                        'advance_code' => $code,
                        'advance_date' => (string) ($item['date'] ?? now()->toDateString()),
                        'party_type' => (string) ($item['partyType'] ?? 'Customer'),
                        'party_name' => (string) ($item['partyName'] ?? 'Customer'),
                        'party_phone' => $item['partyPhone'] ?? null,
                        'business_category' => (string) ($item['businessCategory'] ?? 'All'),
                        'total_amount' => round((float) ($item['totalAmount'] ?? 0), 2),
                        'adjusted_amount' => round((float) ($item['adjustedAmount'] ?? 0), 2),
                        'refunded_amount' => round((float) ($item['refundedAmount'] ?? 0), 2),
                        'remaining_balance' => round((float) ($item['remainingBalance'] ?? 0), 2),
                        'payment_method' => (string) ($item['paymentMethod'] ?? 'Cash'),
                        'account_ref' => $item['accountId'] ?? null,
                        'reference_no' => $item['referenceNo'] ?? null,
                        'status' => (string) ($item['status'] ?? 'Active'),
                        'notes' => $item['notes'] ?? null,
                        'history' => $item['history'] ?? [],
                        'created_by' => (string) ($item['createdBy'] ?? $actor),
                    ]
                );
                $seenIds[] = $adv->id;
            }

            FinanceAdvance::whereNotIn('id', $seenIds)->delete();

            return FinanceAdvance::latest('advance_date')->latest('id')->take(300)->get()
                ->map(fn (FinanceAdvance $a) => FinanceSerializer::advanceToFrontend($a))
                ->values()
                ->all();
        });
    }

    public function syncCashMovements(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('cash-' . strtolower(Str::random(8))));
                $type = (string) ($item['type'] ?? 'Cash In');
                $direction = in_array($type, ['Cash Out', 'Bank Deposit'], true) ? 'Out' : 'In';
                $bankRef = $item['bankAccountId'] ?? null;
                $bankAcc = $bankRef ? BankMfsAccount::where('frontend_id', $bankRef)->first() : null;
                $existing = CashMovement::where('frontend_id', $fid)->first();

                $mov = CashMovement::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['frontend_id' => $fid],
                    [
                        'frontend_id' => $fid,
                        'reference_no' => (string) ($item['referenceNo'] ?? ($existing?->reference_no ?? ('CSH-' . strtoupper(Str::random(6))))),
                        'bank_mfs_account_id' => $bankAcc?->id,
                        'bank_account_ref' => $bankRef,
                        'direction' => $direction,
                        'movement_type' => $type,
                        'business_category' => (string) ($item['businessCategory'] ?? 'All'),
                        'category' => $type,
                        'amount' => round((float) ($item['amount'] ?? 0), 2),
                        'counterparty' => $item['counterparty'] ?? null,
                        'notes' => $item['notes'] ?? null,
                        'actor_name' => (string) ($item['recordedBy'] ?? $actor),
                        'occurred_at' => (string) ($item['date'] ?? now()->toDateString()) . ' ' . now()->format('H:i:s'),
                    ]
                );
                $seenIds[] = $mov->id;
            }

            CashMovement::whereNotIn('id', $seenIds)->delete();

            return CashMovement::with('account')->latest('occurred_at')->latest('id')->take(500)->get()
                ->map(fn (CashMovement $c) => FinanceSerializer::cashMovementToFrontend($c))
                ->values()
                ->all();
        });
    }

    public function syncReconBatches(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('recon-' . strtolower(Str::random(8))));
                $rec = FinanceReconciliation::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'record_kind' => 'batch',
                        'batch_code' => (string) ($item['batchCode'] ?? ('REC-' . strtoupper(Str::random(6)))),
                        'recon_date' => (string) ($item['date'] ?? now()->toDateString()),
                        'channel' => (string) ($item['channel'] ?? 'bKash Merchant'),
                        'account_ref' => $item['accountId'] ?? null,
                        'file_name' => $item['fileName'] ?? null,
                        'statement_total' => round((float) ($item['statementTotal'] ?? 0), 2),
                        'system_total' => round((float) ($item['systemTotal'] ?? 0), 2),
                        'difference' => round((float) ($item['difference'] ?? 0), 2),
                        'matched_count' => (int) ($item['matchedCount'] ?? 0),
                        'unmatched_count' => (int) ($item['unmatchedCount'] ?? 0),
                        'status' => (string) ($item['status'] ?? 'Pending'),
                        'rows' => $item['rows'] ?? [],
                        'verified_by' => (string) ($item['reconciledBy'] ?? $actor),
                    ]
                );
                $seenIds[] = $rec->id;
            }

            FinanceReconciliation::where('record_kind', 'batch')->whereNotIn('id', $seenIds)->delete();

            return FinanceReconciliation::where('record_kind', 'batch')->latest('recon_date')->latest('id')->take(200)->get()
                ->map(fn (FinanceReconciliation $r) => FinanceSerializer::reconBatchToFrontend($r))
                ->values()
                ->all();
        });
    }

    public function syncLegacyReconciliations(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $item) {
                $numId = isset($item['id']) && is_numeric($item['id']) ? (int) $item['id'] : random_int(100000, 999999);
                $fid = 'recon-rec-' . $numId;
                $sys = round((float) ($item['systemOrderAmount'] ?? 0), 2);
                $gw = round((float) ($item['gatewayReceivedAmount'] ?? 0), 2);

                $rec = FinanceReconciliation::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'record_kind' => 'record',
                        'batch_code' => 'LEGACY-' . $numId,
                        'recon_date' => (string) ($item['date'] ?? now()->toDateString()),
                        'channel' => (string) ($item['channel'] ?? 'bKash Merchant'),
                        'gateway_ref_trx' => (string) ($item['gatewayRefTrx'] ?? ''),
                        'statement_total' => $gw,
                        'system_total' => $sys,
                        'difference' => round($gw - $sys, 2),
                        'status' => (string) ($item['status'] ?? 'Matched'),
                        'verified_by' => (string) ($item['verifiedBy'] ?? $actor),
                    ]
                );
                $seenIds[] = $rec->id;
            }

            FinanceReconciliation::where('record_kind', 'record')->whereNotIn('id', $seenIds)->delete();

            return FinanceReconciliation::where('record_kind', 'record')->latest('recon_date')->latest('id')->take(300)->get()
                ->map(fn (FinanceReconciliation $r) => FinanceSerializer::legacyReconToFrontend($r))
                ->values()
                ->all();
        });
    }

    public function syncChartOfAccounts(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('coa-' . strtolower(Str::random(6))));
                $code = (string) ($item['code'] ?? ('ACC-' . strtoupper(Str::random(4))));
                $cat = (string) ($item['category'] ?? 'Asset');
                $dbType = $cat === 'Revenue' ? 'Income' : $cat;

                $existing = Account::where('frontend_id', $fid)->orWhere('code', $code)->first();
                $account = Account::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['code' => $code],
                    [
                        'frontend_id' => $fid,
                        'code' => $code,
                        'name' => (string) ($item['name'] ?? 'Account'),
                        'type' => $dbType,
                        'sub_type' => (string) ($item['subType'] ?? 'General'),
                        'parent_account_id' => $item['parentAccountId'] ?? null,
                        'parent_account_name' => $item['parentAccountName'] ?? null,
                        'linked_bank_mfs_id' => $item['linkedBankMfsId'] ?? null,
                        'normal_balance' => (string) ($item['normalBalance'] ?? (in_array($cat, ['Asset', 'Expense'], true) ? 'Debit' : 'Credit')),
                        'opening_balance' => round((float) ($item['openingBalance'] ?? 0), 2),
                        'description' => $item['description'] ?? null,
                        'current_balance' => $existing ? $existing->current_balance : round((float) ($item['openingBalance'] ?? 0), 2),
                        'is_active' => (($item['status'] ?? 'Active') === 'Active'),
                        'is_system_default' => (bool) ($item['isSystemDefault'] ?? false),
                    ]
                );
                $seenIds[] = $account->id;
            }

            // Archive instead of deleting any account with posted journal lines
            Account::whereNotIn('id', $seenIds)->whereDoesntHave('journalLines')->delete();

            return Account::orderBy('code')->orderBy('id')->get()
                ->map(fn (Account $a) => FinanceSerializer::chartAccountToFrontend($a))
                ->values()
                ->all();
        });
    }

    public function syncJournalEntries(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('je-' . strtolower(Str::random(8))));
                $entryNo = (string) ($item['entryNumber'] ?? ('JRN-' . now()->format('ymd') . '-' . strtoupper(Str::random(4))));
                $lines = is_array($item['lines'] ?? null) ? $item['lines'] : [];

                $totalDebit = round(array_sum(array_map(fn ($l) => (float) ($l['debit'] ?? 0), $lines)), 2);
                $totalCredit = round(array_sum(array_map(fn ($l) => (float) ($l['credit'] ?? 0), $lines)), 2);
                $status = (string) ($item['status'] ?? 'Posted');

                if ($status === 'Posted' && (abs($totalDebit - $totalCredit) > 0.01 || $totalDebit <= 0)) {
                    throw new RuntimeException('Journal entry ' . $entryNo . ' must be balanced before posting.');
                }

                $existing = JournalEntry::where('frontend_id', $fid)->orWhere('entry_no', $entryNo)->first();
                $entry = JournalEntry::updateOrCreate(
                    $existing ? ['id' => $existing->id] : ['entry_no' => $entryNo],
                    [
                        'frontend_id' => $fid,
                        'entry_no' => $entryNo,
                        'entry_date' => (string) ($item['date'] ?? now()->toDateString()),
                        'reference' => $item['reference'] ?? null,
                        'source_ref_id' => $item['sourceRefId'] ?? null,
                        'reference_type' => (string) ($item['sourceType'] ?? 'Manual'),
                        'division' => 'All',
                        'description' => (string) ($item['memo'] ?? 'Journal Entry'),
                        'status' => $status,
                        'total_debit' => $totalDebit,
                        'total_credit' => $totalCredit,
                        'created_by' => (string) ($item['createdBy'] ?? $actor),
                        'posted_at' => $item['postedAt'] ?? ($status === 'Posted' ? now() : null),
                        'reversed_at' => $item['reversedAt'] ?? ($status === 'Reversed' ? now() : null),
                    ]
                );

                $entry->lines()->delete();
                foreach ($lines as $line) {
                    $accRef = $line['accountId'] ?? null;
                    $accCode = $line['accountCode'] ?? null;
                    $account = Account::when($accRef, fn ($q) => $q->where('frontend_id', $accRef))
                        ->when($accCode, fn ($q) => $q->orWhere('code', $accCode))
                        ->first();
                    if (! $account) {
                        $account = Account::firstOrCreate(
                            ['code' => $accCode ?: '9999'],
                            [
                                'frontend_id' => $accRef ?: ('coa-' . Str::random(6)),
                                'name' => (string) ($line['accountName'] ?? 'Suspense Account'),
                                'type' => 'Asset',
                                'sub_type' => 'General',
                                'normal_balance' => 'Debit',
                                'is_active' => true,
                            ]
                        );
                    }

                    JournalEntryLine::create([
                        'frontend_id' => $line['id'] ?? ('jl-' . strtolower(Str::random(6))),
                        'journal_entry_id' => $entry->id,
                        'account_id' => $account->id,
                        'account_ref' => $accRef ?: $account->frontend_id,
                        'account_code' => $accCode ?: $account->code,
                        'account_name' => (string) ($line['accountName'] ?? $account->name),
                        'debit' => round((float) ($line['debit'] ?? 0), 2),
                        'credit' => round((float) ($line['credit'] ?? 0), 2),
                        'memo' => $line['description'] ?? null,
                    ]);
                }

                $seenIds[] = $entry->id;
            }

            JournalEntry::whereNotIn('id', $seenIds)->delete();

            return JournalEntry::with('lines.account')->latest('entry_date')->latest('id')->take(500)->get()
                ->map(fn (JournalEntry $j) => FinanceSerializer::journalEntryToFrontend($j))
                ->values()
                ->all();
        });
    }

    public function syncTaxRules(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('tax-rule-' . strtolower(Str::random(6))));
                $rule = TaxRule::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'name' => (string) ($item['name'] ?? 'VAT Rule'),
                        'tax_code' => (string) ($item['taxCode'] ?? 'VAT-BD'),
                        'division' => 'All',
                        'applies_to' => (string) ($item['appliesTo'] ?? 'All Sales'),
                        'registration_bin' => $item['registrationBin'] ?? null,
                        'rate_pct' => round((float) ($item['ratePercent'] ?? 0), 2),
                        'is_inclusive' => (($item['mode'] ?? 'Inclusive') === 'Inclusive'),
                        'is_active' => (($item['status'] ?? 'Active') === 'Active'),
                        'notes' => $item['notes'] ?? null,
                    ]
                );
                $seenIds[] = $rule->id;
            }

            TaxRule::whereNotIn('id', $seenIds)->delete();

            return TaxRule::orderBy('id')->get()
                ->map(fn (TaxRule $t) => FinanceSerializer::taxRuleToFrontend($t))
                ->values()
                ->all();
        });
    }

    public function syncTaxRecords(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('tax-rec-' . strtolower(Str::random(6))));
                $rec = TaxRecord::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'period' => (string) ($item['period'] ?? now()->format('Y-m')),
                        'rule_id' => $item['ruleId'] ?? null,
                        'rule_name' => (string) ($item['ruleName'] ?? 'Standard VAT'),
                        'rate_percent' => round((float) ($item['ratePercent'] ?? 0), 2),
                        'taxable_sales' => round((float) ($item['taxableSales'] ?? 0), 2),
                        'tax_collected' => round((float) ($item['taxCollected'] ?? 0), 2),
                        'input_tax_credit' => round((float) ($item['inputTaxCredit'] ?? 0), 2),
                        'net_payable' => round((float) ($item['netPayable'] ?? 0), 2),
                        'challan_ref' => $item['challanRef'] ?? null,
                        'filed_at' => $item['filedAt'] ?? null,
                        'status' => (string) ($item['status'] ?? 'Calculated'),
                        'notes' => $item['notes'] ?? null,
                    ]
                );
                $seenIds[] = $rec->id;
            }

            TaxRecord::whereNotIn('id', $seenIds)->delete();

            return TaxRecord::latest('period')->latest('id')->get()
                ->map(fn (TaxRecord $r) => FinanceSerializer::taxRecordToFrontend($r))
                ->values()
                ->all();
        });
    }

    public function syncBudgets(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $seenIds = [];
            foreach ($items as $item) {
                $fid = (string) ($item['id'] ?? ('bdg-' . strtolower(Str::random(6))));
                $budget = FinanceBudget::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'title' => (string) ($item['title'] ?? 'Operating Budget'),
                        'period' => (string) ($item['period'] ?? now()->format('Y-m')),
                        'period_type' => (string) ($item['periodType'] ?? 'Monthly'),
                        'division' => (string) ($item['businessCategory'] ?? 'All'),
                        'budget_type' => (string) ($item['budgetType'] ?? 'Expense Limit'),
                        'category' => (string) ($item['category'] ?? 'All Operating Expenses'),
                        'budget_amount' => round((float) ($item['allocatedAmount'] ?? 0), 2),
                        'alert_threshold_percent' => round((float) ($item['alertThresholdPercent'] ?? 80), 2),
                        'owner' => $item['owner'] ?? null,
                        'notes' => $item['notes'] ?? null,
                        'status' => (string) ($item['status'] ?? 'Active'),
                    ]
                );
                $seenIds[] = $budget->id;
            }

            FinanceBudget::whereNotIn('id', $seenIds)->delete();

            return FinanceBudget::latest('id')->get()
                ->map(fn (FinanceBudget $b) => FinanceSerializer::budgetToFrontend($b))
                ->values()
                ->all();
        });
    }

    private function resolveBankAccountByMethodOrRef(string $method, ?string $accountRef): ?BankMfsAccount
    {
        if ($accountRef) {
            $byRef = BankMfsAccount::where('frontend_id', $accountRef)
                ->when(is_numeric($accountRef), fn ($q) => $q->orWhere('id', (int) $accountRef))
                ->first();
            if ($byRef) {
                return $byRef;
            }
        }

        $lower = strtolower(trim($method));
        $accounts = BankMfsAccount::where('is_active', true)->get();
        foreach ($accounts as $acc) {
            if (str_contains($lower, strtolower($acc->provider)) || str_contains(strtolower($acc->account_name), $lower)) {
                return $acc;
            }
        }

        return BankMfsAccount::where('is_active', true)->where('is_default', true)->first();
    }
}
