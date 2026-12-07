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
use App\Models\IntegrationProvider;
use App\Models\JournalEntry;
use App\Models\JournalEntryLine;
use App\Models\PayableReceivable;
use App\Models\PaymentMethodConfig;
use App\Models\TaxRecord;
use App\Models\TaxRule;

class FinanceSerializer
{
    public static function maskSecret(?string $value): ?string
    {
        $trimmed = trim((string) $value);
        if ($trimmed === '') {
            return null;
        }
        $len = strlen($trimmed);
        if ($len <= 4) {
            return str_repeat('•', $len);
        }

        return substr($trimmed, 0, 2) . str_repeat('•', max(4, $len - 4)) . substr($trimmed, -2);
    }

    public static function paymentMethodToFrontend(PaymentMethodConfig $m, ?IntegrationProvider $provider = null, ?array $decryptedCreds = null): array
    {
        $hasCreds = (bool) $m->has_gateway_credentials || ($provider && ! empty($provider->encrypted_credentials));
        $maskedStoreId = $m->masked_store_id ?: ($decryptedCreds['storeId'] ?? null ? self::maskSecret((string) $decryptedCreds['storeId']) : null);
        $maskedApiKey = $m->masked_api_key ?: ($decryptedCreds['apiKey'] ?? null ? self::maskSecret((string) $decryptedCreds['apiKey']) : null);

        return array_filter([
            'id' => $m->frontend_id,
            'name' => $m->name,
            'type' => $m->type,
            'category' => $m->category,
            'displayOrder' => (int) $m->display_order,
            'enabled' => (bool) $m->enabled,
            'showOnWebsiteCheckout' => (bool) $m->show_on_website_checkout,
            'showOnPos' => (bool) $m->show_on_pos,
            'showOnManualOrder' => (bool) $m->show_on_manual_order,
            'linkedAccountId' => $m->linked_account_ref,
            'accountNumber' => $m->account_number,
            'accountTitle' => $m->account_title,
            'instructions' => $m->instructions,
            'feePercent' => (float) $m->fee_percent,
            'sandboxMode' => (bool) $m->sandbox_mode,
            'hasGatewayCredentials' => $hasCreds,
            'maskedStoreId' => $maskedStoreId,
            'maskedApiKey' => $maskedApiKey,
            'lastTestStatus' => $m->last_test_status ?: 'Not Tested',
            'lastTestedAt' => $m->last_tested_at?->toIso8601String(),
            'updatedAt' => $m->updated_at?->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function bankMfsToFrontend(BankMfsAccount $a): array
    {
        return array_filter([
            'id' => $a->frontend_id ?: ('bank-' . $a->id),
            'storeId' => $a->store_id,
            'kind' => $a->kind ?: ($a->provider === 'Bank' ? 'Bank' : 'MFS'),
            'provider' => $a->provider,
            'accountTitle' => $a->account_name,
            'accountNumber' => $a->account_number ?: '',
            'branchOrType' => $a->branch_or_routing,
            'branchAddress' => $a->branch_address,
            'routingNumber' => $a->routing_number,
            'swiftCode' => $a->swift_code,
            'logoUrl' => $a->logo_url,
            'instructions' => $a->instructions,
            'showOnWebsite' => (bool) $a->show_on_website,
            'balance' => round((float) $a->current_balance, 2),
            'status' => $a->is_active ? 'Active' : 'Inactive',
            'updatedAt' => $a->updated_at?->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function expenseToFrontend(Expense $e): array
    {
        $numericId = $e->frontend_id ? (int) $e->frontend_id : (int) $e->id;
        $attachment = $e->attachment_url ?: $e->receipt_url;

        return array_filter([
            'id' => $numericId,
            'storeId' => $e->store_id,
            'date' => $e->expense_date?->toDateString() ?? now()->toDateString(),
            'category' => $e->category,
            'categoryId' => $e->category_id,
            'businessCategory' => $e->division ?: 'All',
            'accountId' => $e->account_ref,
            'amount' => round((float) $e->amount, 2),
            'paidTo' => $e->vendor ?: $e->title,
            'method' => $e->payment_method ?: 'Cash',
            'receiptNo' => $e->receipt_no ?: $e->expense_no,
            'attachmentUrl' => $attachment,
            'receiptFileName' => $e->receipt_file_name,
            'receiptDataUrl' => $e->receipt_data_url,
            'status' => $e->status ?: 'Paid',
            'approvalStatus' => $e->approval_status ?: 'Approved',
            'approvedBy' => $e->approved_by,
            'approvalDate' => $e->approval_date,
            'rejectionReason' => $e->rejection_reason,
            'note' => $e->notes ?: $e->title,
            'createdBy' => $e->created_by ?: ($e->approved_by ?: 'Admin'),
        ], static fn ($v) => $v !== null);
    }

    public static function financialTransactionToFrontend(FinancialTransaction $t): array
    {
        return array_filter([
            'id' => $t->frontend_id ?: ('fin-tx-' . $t->id),
            'transactionCode' => $t->reference_no,
            'date' => $t->transacted_at?->toDateString() ?? now()->toDateString(),
            'type' => $t->type,
            'businessCategory' => $t->division ?: 'All',
            'partyName' => $t->party_name ?: ($t->category ?: 'Customer'),
            'partyPhone' => $t->party_phone,
            'referenceType' => $t->reference_type,
            'referenceId' => $t->reference_id,
            'orderId' => $t->order_id,
            'referenceNumber' => $t->reference_number,
            'paymentMethod' => $t->payment_method ?: 'Cash',
            'accountId' => $t->account_ref,
            'accountName' => $t->account_name,
            'amount' => round((float) $t->amount, 2),
            'fee' => round((float) $t->fee, 2),
            'netAmount' => round((float) $t->net_amount, 2),
            'status' => $t->status ?: 'Completed',
            'trxId' => $t->trx_id,
            'notes' => $t->notes,
            'receiptName' => $t->receipt_name,
            'receiptUrl' => $t->receipt_url,
            'createdBy' => $t->created_by ?: 'System',
            'createdAt' => $t->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'editedBy' => $t->edited_by,
            'editedAt' => $t->edited_at?->toIso8601String(),
            'reversedAt' => $t->reversed_at?->toIso8601String(),
            'reversedBy' => $t->reversed_by,
        ], static fn ($v) => $v !== null);
    }

    public static function incomeEntryToFrontend(FinanceIncomeEntry $i): array
    {
        return array_filter([
            'id' => $i->frontend_id ?: ('inc-' . $i->id),
            'incomeCode' => $i->income_code,
            'date' => $i->income_date?->toDateString() ?? now()->toDateString(),
            'title' => $i->title,
            'categoryId' => $i->category_id,
            'categoryName' => $i->category_name,
            'businessCategory' => $i->business_category ?: 'All',
            'sourceParty' => $i->source_party,
            'paymentMethod' => $i->payment_method,
            'accountId' => $i->account_ref,
            'amount' => round((float) $i->amount, 2),
            'referenceNo' => $i->reference_no,
            'attachmentUrl' => $i->attachment_url,
            'attachmentName' => $i->attachment_name,
            'notes' => $i->notes,
            'createdBy' => $i->created_by ?: 'Admin',
            'createdAt' => $i->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function categoryToFrontend(FinanceCategory $c): array
    {
        return array_filter([
            'id' => $c->frontend_id ?: ('fcat-' . $c->id),
            'name' => $c->name,
            'kind' => $c->kind,
            'businessCategory' => $c->business_category ?: 'All',
            'description' => $c->description,
            'isDefault' => (bool) $c->is_default,
            'status' => $c->status ?: 'Active',
            'createdAt' => $c->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function payableToFrontend(PayableReceivable $p): array
    {
        $total = round((float) $p->total_amount, 2);
        $paid = round((float) $p->paid_amount, 2);

        return array_filter([
            'id' => $p->frontend_id ?: ('pay-' . $p->id),
            'billNumber' => $p->ref_no,
            'vendorType' => $p->vendor_or_customer_type ?: 'Supplier',
            'vendorName' => $p->party_name,
            'vendorPhone' => $p->party_phone,
            'businessCategory' => $p->business_category ?: 'All',
            'billDate' => $p->bill_or_invoice_date?->toDateString() ?? $p->created_at?->toDateString() ?? now()->toDateString(),
            'dueDate' => $p->due_date?->toDateString() ?? now()->toDateString(),
            'totalAmount' => $total,
            'paidAmount' => $paid,
            'remainingDue' => round(max(0.0, $total - $paid), 2),
            'status' => $p->status ?: 'Unpaid',
            'linkedPurchaseId' => $p->reference_type === 'purchase' && $p->reference_id ? (int) $p->reference_id : null,
            'invoiceAttachmentName' => $p->attachment_name,
            'invoiceAttachmentUrl' => $p->attachment_url,
            'notes' => $p->notes,
            'paymentHistory' => is_array($p->history) ? $p->history : [],
            'createdAt' => $p->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $p->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function receivableToFrontend(PayableReceivable $r): array
    {
        $total = round((float) $r->total_amount, 2);
        $received = round((float) $r->paid_amount, 2);

        return array_filter([
            'id' => $r->frontend_id ?: ('rec-' . $r->id),
            'invoiceNumber' => $r->ref_no,
            'customerType' => $r->vendor_or_customer_type ?: 'Customer',
            'partyName' => $r->party_name,
            'partyPhone' => $r->party_phone,
            'businessCategory' => $r->business_category ?: 'All',
            'invoiceDate' => $r->bill_or_invoice_date?->toDateString() ?? $r->created_at?->toDateString() ?? now()->toDateString(),
            'dueDate' => $r->due_date?->toDateString() ?? now()->toDateString(),
            'totalAmount' => $total,
            'receivedAmount' => $received,
            'remainingDue' => round(max(0.0, $total - $received), 2),
            'status' => $r->status ?: 'Unpaid',
            'linkedOrderId' => $r->reference_type === 'order' && $r->reference_id ? (int) $r->reference_id : null,
            'linkedBookingId' => $r->linked_booking_id,
            'invoiceAttachmentName' => $r->attachment_name,
            'invoiceAttachmentUrl' => $r->attachment_url,
            'notes' => $r->notes,
            'collectionHistory' => is_array($r->history) ? $r->history : [],
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $r->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function advanceToFrontend(FinanceAdvance $a): array
    {
        return array_filter([
            'id' => $a->frontend_id ?: ('adv-' . $a->id),
            'advanceCode' => $a->advance_code,
            'date' => $a->advance_date?->toDateString() ?? now()->toDateString(),
            'partyType' => $a->party_type,
            'partyName' => $a->party_name,
            'partyPhone' => $a->party_phone,
            'businessCategory' => $a->business_category ?: 'All',
            'totalAmount' => round((float) $a->total_amount, 2),
            'adjustedAmount' => round((float) $a->adjusted_amount, 2),
            'refundedAmount' => round((float) $a->refunded_amount, 2),
            'remainingBalance' => round((float) $a->remaining_balance, 2),
            'paymentMethod' => $a->payment_method,
            'accountId' => $a->account_ref,
            'referenceNo' => $a->reference_no,
            'status' => $a->status ?: 'Active',
            'notes' => $a->notes,
            'history' => is_array($a->history) ? $a->history : [],
            'createdBy' => $a->created_by ?: 'Admin',
            'createdAt' => $a->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $a->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function cashMovementToFrontend(CashMovement $c): array
    {
        return array_filter([
            'id' => $c->frontend_id ?: ('cash-' . $c->id),
            'date' => $c->occurred_at?->toDateString() ?? now()->toDateString(),
            'type' => $c->movement_type ?: ($c->direction === 'Out' ? 'Cash Out' : 'Cash In'),
            'businessCategory' => $c->business_category ?: 'All',
            'amount' => round((float) $c->amount, 2),
            'counterparty' => $c->counterparty,
            'bankAccountId' => $c->bank_account_ref ?: ($c->account?->frontend_id ?? null),
            'referenceNo' => $c->reference_no,
            'notes' => $c->notes,
            'recordedBy' => $c->actor_name ?: 'Admin',
            'createdAt' => $c->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function transferToFrontend(FinanceAccountTransfer $t): array
    {
        return array_filter([
            'id' => $t->frontend_id ?: ('trf-' . $t->id),
            'transferCode' => $t->transfer_code,
            'date' => $t->transfer_date?->toDateString() ?? now()->toDateString(),
            'fromAccountId' => $t->from_account_ref ?: ($t->fromAccount?->frontend_id ?? ('bank-' . $t->from_account_id)),
            'fromAccountName' => $t->from_account_name,
            'toAccountId' => $t->to_account_ref ?: ($t->toAccount?->frontend_id ?? ('bank-' . $t->to_account_id)),
            'toAccountName' => $t->to_account_name,
            'amount' => round((float) $t->amount, 2),
            'fee' => round((float) $t->fee, 2),
            'referenceNo' => $t->reference_no,
            'notes' => $t->notes,
            'createdBy' => $t->created_by ?: 'Admin',
            'createdAt' => $t->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function reconBatchToFrontend(FinanceReconciliation $r): array
    {
        return array_filter([
            'id' => $r->frontend_id ?: ('recon-' . $r->id),
            'batchCode' => $r->batch_code ?: ('REC-' . $r->id),
            'date' => $r->recon_date?->toDateString() ?? now()->toDateString(),
            'channel' => $r->channel,
            'accountId' => $r->account_ref,
            'fileName' => $r->file_name,
            'statementTotal' => round((float) $r->statement_total, 2),
            'systemTotal' => round((float) $r->system_total, 2),
            'difference' => round((float) $r->difference, 2),
            'matchedCount' => (int) $r->matched_count,
            'unmatchedCount' => (int) $r->unmatched_count,
            'status' => $r->status ?: 'Pending',
            'rows' => is_array($r->rows) ? $r->rows : [],
            'reconciledBy' => $r->verified_by ?: 'Admin',
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function legacyReconToFrontend(FinanceReconciliation $r): array
    {
        $numericId = is_numeric(str_replace('recon-rec-', '', (string) $r->frontend_id))
            ? (int) str_replace('recon-rec-', '', (string) $r->frontend_id)
            : (int) $r->id;

        return [
            'id' => $numericId,
            'date' => $r->recon_date?->toDateString() ?? now()->toDateString(),
            'channel' => $r->channel,
            'gatewayRefTrx' => $r->gateway_ref_trx ?: ($r->batch_code ?: ''),
            'systemOrderAmount' => round((float) $r->system_total, 2),
            'gatewayReceivedAmount' => round((float) $r->statement_total, 2),
            'status' => $r->status ?: 'Matched',
            'verifiedBy' => $r->verified_by ?: 'Admin',
        ];
    }

    public static function chartAccountToFrontend(Account $a): array
    {
        $category = $a->type === 'Income' ? 'Revenue' : $a->type;
        $defaultNormal = in_array($category, ['Asset', 'Expense'], true) ? 'Debit' : 'Credit';

        return array_filter([
            'id' => $a->frontend_id ?: ('coa-' . $a->id),
            'code' => $a->code,
            'name' => $a->name,
            'category' => $category,
            'subType' => $a->sub_type ?: 'General',
            'parentAccountId' => $a->parent_account_id,
            'parentAccountName' => $a->parent_account_name,
            'linkedBankMfsId' => $a->linked_bank_mfs_id,
            'normalBalance' => $a->normal_balance ?: $defaultNormal,
            'openingBalance' => round((float) ($a->opening_balance ?: $a->current_balance), 2),
            'description' => $a->description,
            'status' => $a->is_active ? 'Active' : 'Archived',
            'isSystemDefault' => (bool) $a->is_system_default,
            'createdAt' => $a->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $a->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function journalEntryToFrontend(JournalEntry $j): array
    {
        $lines = $j->relationLoaded('lines') ? $j->lines : $j->lines()->with('account')->get();
        $mappedLines = $lines->map(fn (JournalEntryLine $l) => array_filter([
            'id' => $l->frontend_id ?: ('jl-' . $l->id),
            'accountId' => $l->account_ref ?: ($l->account?->frontend_id ?? ('coa-' . $l->account_id)),
            'accountCode' => $l->account_code ?: ($l->account?->code ?? ''),
            'accountName' => $l->account_name ?: ($l->account?->name ?? 'Account'),
            'description' => $l->memo,
            'debit' => round((float) $l->debit, 2),
            'credit' => round((float) $l->credit, 2),
        ], static fn ($v) => $v !== null))->values()->all();

        $totalDebit = round((float) $j->total_debit, 2);
        $totalCredit = round((float) $j->total_credit, 2);
        if ($totalDebit <= 0 && count($mappedLines) > 0) {
            $totalDebit = round(array_sum(array_column($mappedLines, 'debit')), 2);
        }
        if ($totalCredit <= 0 && count($mappedLines) > 0) {
            $totalCredit = round(array_sum(array_column($mappedLines, 'credit')), 2);
        }

        return array_filter([
            'id' => $j->frontend_id ?: ('je-' . $j->id),
            'entryNumber' => $j->entry_no,
            'date' => $j->entry_date?->toDateString() ?? now()->toDateString(),
            'reference' => $j->reference,
            'sourceRefId' => $j->source_ref_id,
            'memo' => $j->description,
            'sourceType' => $j->reference_type ?: 'Manual',
            'status' => $j->status ?: 'Posted',
            'lines' => $mappedLines,
            'totalDebit' => $totalDebit,
            'totalCredit' => $totalCredit,
            'createdBy' => $j->created_by ?: 'System',
            'postedAt' => $j->posted_at?->toIso8601String(),
            'reversedAt' => $j->reversed_at?->toIso8601String(),
            'createdAt' => $j->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $j->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function taxRuleToFrontend(TaxRule $t): array
    {
        return array_filter([
            'id' => $t->frontend_id ?: ('tax-rule-' . $t->id),
            'name' => $t->name,
            'taxCode' => $t->tax_code ?: ('TAX-' . $t->id),
            'ratePercent' => round((float) $t->rate_pct, 2),
            'appliesTo' => $t->applies_to ?: 'All Sales',
            'mode' => $t->is_inclusive ? 'Inclusive' : 'Exclusive',
            'registrationBin' => $t->registration_bin,
            'status' => $t->is_active ? 'Active' : 'Inactive',
            'notes' => $t->notes,
            'createdAt' => $t->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $t->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function taxRecordToFrontend(TaxRecord $r): array
    {
        return array_filter([
            'id' => $r->frontend_id ?: ('tax-rec-' . $r->id),
            'period' => $r->period,
            'ruleId' => $r->rule_id,
            'ruleName' => $r->rule_name,
            'ratePercent' => round((float) $r->rate_percent, 2),
            'taxableSales' => round((float) $r->taxable_sales, 2),
            'taxCollected' => round((float) $r->tax_collected, 2),
            'inputTaxCredit' => round((float) $r->input_tax_credit, 2),
            'netPayable' => round((float) $r->net_payable, 2),
            'challanRef' => $r->challan_ref,
            'filedAt' => $r->filed_at,
            'status' => $r->status ?: 'Calculated',
            'notes' => $r->notes,
            'updatedAt' => $r->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function budgetToFrontend(FinanceBudget $b): array
    {
        return array_filter([
            'id' => $b->frontend_id ?: ('bdg-' . $b->id),
            'title' => $b->title ?: ($b->category . ' Budget'),
            'period' => $b->period,
            'periodType' => $b->period_type ?: 'Monthly',
            'businessCategory' => $b->division ?: 'All',
            'budgetType' => $b->budget_type ?: 'Expense Limit',
            'category' => $b->category,
            'allocatedAmount' => round((float) $b->budget_amount, 2),
            'alertThresholdPercent' => round((float) ($b->alert_threshold_percent ?: 80), 2),
            'owner' => $b->owner,
            'notes' => $b->notes,
            'status' => $b->status ?: 'Active',
            'createdAt' => $b->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $b->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function fullBootstrapPayload(?EncryptionService $encryption = null): array
    {
        $providers = IntegrationProvider::where('category', 'payment')->get()->keyBy('provider_key');

        $paymentMethods = PaymentMethodConfig::orderBy('display_order')->orderBy('id')->get()
            ->map(function (PaymentMethodConfig $m) use ($providers, $encryption): array {
                $providerKey = strtolower(trim($m->name));
                $provider = $providers->get($m->frontend_id)
                    ?? $providers->first(fn (IntegrationProvider $p) => str_contains($providerKey, strtolower($p->provider_key)) || str_contains(strtolower($p->provider_key), $providerKey));
                $creds = ($provider && $encryption && $provider->encrypted_credentials)
                    ? $encryption->decryptJson($provider->encrypted_credentials)
                    : null;

                return self::paymentMethodToFrontend($m, $provider, $creds);
            })->values()->all();

        return [
            'expenses' => Expense::latest('expense_date')->latest('id')->take(500)->get()->map(fn (Expense $e) => self::expenseToFrontend($e))->values()->all(),
            'reconciliations' => FinanceReconciliation::where('record_kind', 'record')->latest('recon_date')->latest('id')->take(300)->get()->map(fn (FinanceReconciliation $r) => self::legacyReconToFrontend($r))->values()->all(),
            'bankMfsAccounts' => BankMfsAccount::orderByDesc('is_default')->orderBy('id')->get()->map(fn (BankMfsAccount $a) => self::bankMfsToFrontend($a))->values()->all(),
            'paymentMethods' => $paymentMethods,
            'financialTransactions' => FinancialTransaction::latest('transacted_at')->latest('id')->take(800)->get()->map(fn (FinancialTransaction $t) => self::financialTransactionToFrontend($t))->values()->all(),
            'financeIncomeEntries' => FinanceIncomeEntry::latest('income_date')->latest('id')->take(400)->get()->map(fn (FinanceIncomeEntry $i) => self::incomeEntryToFrontend($i))->values()->all(),
            'financeCategories' => FinanceCategory::orderBy('kind')->orderBy('name')->get()->map(fn (FinanceCategory $c) => self::categoryToFrontend($c))->values()->all(),
            'financePayables' => PayableReceivable::where('direction', 'payable')->latest('id')->take(400)->get()->map(fn (PayableReceivable $p) => self::payableToFrontend($p))->values()->all(),
            'financeReceivables' => PayableReceivable::where('direction', 'receivable')->latest('id')->take(400)->get()->map(fn (PayableReceivable $r) => self::receivableToFrontend($r))->values()->all(),
            'financeCashMovements' => CashMovement::with('account')->latest('occurred_at')->latest('id')->take(500)->get()->map(fn (CashMovement $c) => self::cashMovementToFrontend($c))->values()->all(),
            'financeAccountTransfers' => FinanceAccountTransfer::with(['fromAccount', 'toAccount'])->latest('transfer_date')->latest('id')->take(300)->get()->map(fn (FinanceAccountTransfer $t) => self::transferToFrontend($t))->values()->all(),
            'financeReconBatches' => FinanceReconciliation::where('record_kind', 'batch')->latest('recon_date')->latest('id')->take(200)->get()->map(fn (FinanceReconciliation $r) => self::reconBatchToFrontend($r))->values()->all(),
            'financeAdvances' => FinanceAdvance::latest('advance_date')->latest('id')->take(300)->get()->map(fn (FinanceAdvance $a) => self::advanceToFrontend($a))->values()->all(),
            'chartOfAccounts' => Account::orderBy('code')->orderBy('id')->get()->map(fn (Account $a) => self::chartAccountToFrontend($a))->values()->all(),
            'journalEntries' => JournalEntry::with('lines.account')->latest('entry_date')->latest('id')->take(500)->get()->map(fn (JournalEntry $j) => self::journalEntryToFrontend($j))->values()->all(),
            'taxRules' => TaxRule::orderBy('id')->get()->map(fn (TaxRule $t) => self::taxRuleToFrontend($t))->values()->all(),
            'taxRecords' => TaxRecord::latest('period')->latest('id')->get()->map(fn (TaxRecord $r) => self::taxRecordToFrontend($r))->values()->all(),
            'financeBudgets' => FinanceBudget::latest('id')->get()->map(fn (FinanceBudget $b) => self::budgetToFrontend($b))->values()->all(),
        ];
    }
}
