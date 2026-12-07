<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreExpenseRequest;
use App\Models\Account;
use App\Models\CodSettlement;
use App\Models\Expense;
use App\Models\FinancialTransaction;
use App\Models\JournalEntry;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentRefund;
use App\Models\Purchase;
use App\Models\SystemSetting;
use App\Models\TaxRule;
use App\Services\AccountingService;
use App\Services\AuditLogService;
use App\Services\FeatureFlagService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminFinanceController extends Controller
{
    public function __construct(
        private readonly AccountingService $accounting,
        private readonly FeatureFlagService $features,
        private readonly AuditLogService $audit
    ) {
    }

    public function index(Request $request)
    {
        $income = (float) FinancialTransaction::where('type', 'Income')->sum('net_amount');
        $expense = (float) FinancialTransaction::where('type', 'Expense')->sum('net_amount');
        $refund = (float) FinancialTransaction::where('type', 'Refund')->sum('net_amount');

        return view('admin.finance.index', [
            'features' => $this->features->all(),
            'summary' => [
                'income' => $income,
                'expense' => $expense,
                'refund' => $refund,
                'netProfit' => $income - $expense - $refund,
            ],
            'transactions' => FinancialTransaction::orderByDesc('transacted_at')->paginate(25),
            'payments' => Payment::latest()->take(20)->get(),
            'expenses' => Expense::latest()->take(20)->get(),
            'accounts' => Account::orderBy('code')->get(),
            'journals' => JournalEntry::with('lines.account')->latest()->take(15)->get(),
        ]);
    }

    public function overview()
    {
        return $this->index(request());
    }

    public function transactions()
    {
        return view('admin.finance.transactions', [
            'transactions' => FinancialTransaction::orderByDesc('transacted_at')->paginate(30),
        ]);
    }

    public function storeTransaction(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:Income,Expense,Refund,Transfer'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'payment_method' => ['required', 'string', 'max:40'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'reference_no' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:400'],
        ]);

        FinancialTransaction::create([
            'trx_code' => 'TRX-' . strtoupper(Str::random(8)),
            'type' => $data['type'],
            'division' => $data['division'],
            'payment_method' => $data['payment_method'],
            'amount' => $data['amount'],
            'net_amount' => $data['amount'],
            'reference_no' => $data['reference_no'] ?? null,
            'notes' => $data['notes'] ?? null,
            'status' => 'Posted',
            'transacted_at' => now(),
            'created_by' => $request->user()?->name ?? 'Admin',
        ]);

        return back()->with('success', 'Financial transaction posted.');
    }

    public function payments()
    {
        return view('admin.finance.payments', [
            'payments' => Payment::latest()->paginate(30),
        ]);
    }

    public function paymentMethods()
    {
        return view('admin.finance.payment-methods', [
            'paymentSettings' => SystemSetting::where('key', 'payment_settings')->value('value') ?? [],
        ]);
    }

    public function savePaymentMethod(Request $request)
    {
        $setting = SystemSetting::firstOrNew(['key' => 'payment_settings']);
        $setting->section = 'payment';
        $setting->value = array_merge(is_array($setting->value) ? $setting->value : [], $request->except(['_token']));
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Payment method configuration saved.');
    }

    public function reconcile()
    {
        return view('admin.finance.reconcile', [
            'pendingPayments' => Payment::where('status', 'Pending')->latest()->paginate(25),
            'verifiedPayments' => Payment::where('status', 'Verified')->latest()->take(20)->get(),
        ]);
    }

    public function verifyPayment(Request $request, Payment $payment)
    {
        $payment->update([
            'status' => 'Verified',
            'callback_verified' => true,
            'paid_at' => now(),
        ]);

        if ($payment->payable_type === 'order' && $payment->payable_id) {
            Order::where('id', $payment->payable_id)->update(['verified_payment' => true]);
        }

        $this->audit->record('finance', 'Payment Verified', Payment::class, $payment->id, [], $request);

        return back()->with('success', "Payment {$payment->payment_ref} verified.");
    }

    public function payablesReceivables()
    {
        return view('admin.finance.payables-receivables', [
            'receivables' => Order::where('due_amount', '>', 0)->where('status', '!=', 'Cancelled')->latest()->take(40)->get(),
            'payables' => Purchase::with('supplier')->where('due_amount', '>', 0)->latest()->take(40)->get(),
        ]);
    }

    public function refunds()
    {
        return view('admin.finance.refunds', [
            'refunds' => PaymentRefund::with(['payment', 'order'])->latest()->paginate(25),
            'payments' => Payment::latest()->take(40)->get(),
        ]);
    }

    public function codSettlements()
    {
        return view('admin.finance.cod-settlements', [
            'settlements' => CodSettlement::latest()->paginate(25),
        ]);
    }

    public function advances()
    {
        return view('admin.finance.advances', [
            'advanceOrders' => Order::where('advance_paid', '>', 0)->latest()->paginate(25),
        ]);
    }

    public function income()
    {
        return view('admin.finance.income', [
            'transactions' => FinancialTransaction::where('type', 'Income')->orderByDesc('transacted_at')->paginate(30),
        ]);
    }

    public function expenses()
    {
        return view('admin.finance.expenses', [
            'expenses' => Expense::latest()->paginate(30),
        ]);
    }

    public function destroyExpense(Expense $expense)
    {
        $expense->delete();

        return back()->with('success', 'Expense deleted.');
    }

    public function expenseCategories()
    {
        return view('admin.finance.expense-categories', [
            'categories' => Expense::selectRaw('category, count(*) as total_count, coalesce(sum(amount),0) as total_amount')
                ->groupBy('category')
                ->get(),
        ]);
    }

    public function cashBanking()
    {
        return view('admin.finance.cash-banking', [
            'accounts' => Account::where('type', 'Asset')->orderBy('code')->get(),
            'transfers' => FinancialTransaction::where('type', 'Transfer')->orderByDesc('transacted_at')->take(25)->get(),
        ]);
    }

    public function transferFunds(Request $request)
    {
        $data = $request->validate([
            'from_account' => ['required', 'string', 'max:80'],
            'to_account' => ['required', 'string', 'max:80', 'different:from_account'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        FinancialTransaction::create([
            'trx_code' => 'TRF-' . strtoupper(Str::random(7)),
            'type' => 'Transfer',
            'division' => 'All',
            'payment_method' => $data['from_account'] . ' -> ' . $data['to_account'],
            'amount' => $data['amount'],
            'net_amount' => $data['amount'],
            'notes' => $data['notes'] ?? null,
            'status' => 'Posted',
            'transacted_at' => now(),
            'created_by' => $request->user()?->name ?? 'Admin',
        ]);

        return back()->with('success', 'Internal fund transfer recorded.');
    }

    public function export(): StreamedResponse
    {
        $txs = FinancialTransaction::orderByDesc('transacted_at')->take(1000)->get();

        return response()->streamDownload(function () use ($txs): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['Code', 'Type', 'Division', 'Method', 'Amount', 'Reference', 'Date']);
            foreach ($txs as $t) {
                fputcsv($out, [$t->trx_code, $t->type, $t->division, $t->payment_method, $t->net_amount, $t->reference_no, $t->transacted_at?->toDateTimeString()]);
            }
            fclose($out);
        }, 'alvina-finance-ledger.csv', ['Content-Type' => 'text/csv']);
    }

    public function accountingLedger()
    {
        return view('admin.finance.accounting', [
            'accounts' => Account::orderBy('code')->get(),
            'journals' => JournalEntry::with('lines.account')->latest()->paginate(25),
        ]);
    }

    public function chartOfAccounts()
    {
        return view('admin.finance.accounts', [
            'accounts' => Account::orderBy('code')->get(),
        ]);
    }

    public function updateAccount(Request $request, Account $account)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:140'],
            'type' => ['required', 'in:Asset,Liability,Equity,Income,Expense'],
            'sub_type' => ['nullable', 'string', 'max:40'],
        ]);

        $account->update($data);

        return back()->with('success', 'Account updated.');
    }

    public function journals()
    {
        return view('admin.finance.journals', [
            'journals' => JournalEntry::with('lines.account')->latest()->paginate(25),
            'accounts' => Account::orderBy('code')->get(),
        ]);
    }

    public function showJournal(JournalEntry $entry)
    {
        return view('admin.finance.journal-show', [
            'entry' => $entry->load('lines.account'),
        ]);
    }

    public function taxRules()
    {
        return view('admin.finance.tax-rules', [
            'rules' => TaxRule::orderBy('name')->get(),
        ]);
    }

    public function storeTaxRule(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'rate_pct' => ['required', 'numeric', 'min:0', 'max:50'],
            'is_inclusive' => ['nullable', 'boolean'],
        ]);

        TaxRule::create([
            'name' => $data['name'],
            'division' => $data['division'],
            'rate_pct' => $data['rate_pct'],
            'is_inclusive' => $request->boolean('is_inclusive'),
            'is_active' => true,
        ]);

        return back()->with('success', 'Tax rule saved.');
    }

    public function destroyTaxRule(TaxRule $rule)
    {
        $rule->delete();

        return back()->with('success', 'Tax rule removed.');
    }

    public function budgets()
    {
        return view('admin.finance.budgets', [
            'budgets' => SystemSetting::where('key', 'finance_budgets')->value('value') ?? ['items' => []],
        ]);
    }

    public function saveBudget(Request $request)
    {
        $data = $request->validate([
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'period_month' => ['required', 'string', 'max:20'],
            'limit_amount' => ['required', 'numeric', 'min:0'],
        ]);

        $setting = SystemSetting::firstOrNew(['key' => 'finance_budgets']);
        $setting->section = 'finance';
        $items = is_array($setting->value['items'] ?? null) ? $setting->value['items'] : [];
        $items[] = $data;
        $setting->value = ['items' => $items];
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        return back()->with('success', 'Budget allocation saved.');
    }

    public function financialStatements()
    {
        $income = (float) FinancialTransaction::where('type', 'Income')->sum('net_amount');
        $expense = (float) FinancialTransaction::where('type', 'Expense')->sum('net_amount');
        $refund = (float) FinancialTransaction::where('type', 'Refund')->sum('net_amount');

        return view('admin.finance.statements', [
            'income' => $income,
            'expense' => $expense,
            'refund' => $refund,
            'netProfit' => $income - $expense - $refund,
            'accounts' => Account::orderBy('code')->get(),
        ]);
    }

    public function storeExpense(StoreExpenseRequest $request)
    {
        $expense = $this->accounting->recordExpense($request->validated(), $request->user()?->name ?? 'Admin');
        $this->audit->record('finance', 'Expense Recorded', Expense::class, $expense->id, ['expense_no' => $expense->expense_no], $request);

        return back()->with('success', "Expense {$expense->expense_no} recorded.");
    }

    public function storeAccount(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', 'unique:accounts,code'],
            'name' => ['required', 'string', 'max:140'],
            'type' => ['required', 'in:Asset,Liability,Equity,Income,Expense'],
            'sub_type' => ['nullable', 'string', 'max:40'],
        ]);

        Account::create($data);

        return back()->with('success', 'Ledger account added.');
    }

    public function storeJournal(Request $request)
    {
        $data = $request->validate([
            'description' => ['required', 'string', 'max:300'],
            'division' => ['nullable', 'string', 'in:All,Dress,Skincare,Beauty Parlour'],
            'lines' => ['required', 'array', 'min:2'],
            'lines.*.account_id' => ['required', 'integer', 'exists:accounts,id'],
            'lines.*.debit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.credit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.memo' => ['nullable', 'string', 'max:200'],
        ]);

        try {
            $entry = $this->accounting->postJournalEntry(
                $data['description'],
                $data['lines'],
                $data['division'] ?? 'All',
                null,
                null,
                null,
                $request->user()?->name ?? 'Admin'
            );
            $this->audit->record('finance', 'Journal Entry Posted', JournalEntry::class, $entry->id, ['entry_no' => $entry->entry_no], $request);

            return back()->with('success', "Journal {$entry->entry_no} posted.");
        } catch (RuntimeException $e) {
            return back()->withErrors(['journal' => $e->getMessage()]);
        }
    }

    public function storeRefund(Request $request, Payment $payment)
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        PaymentRefund::create([
            'refund_ref' => 'RFD-' . strtoupper(Str::random(8)),
            'payment_id' => $payment->id,
            'order_id' => $payment->payable_type === 'order' ? $payment->payable_id : null,
            'amount' => $data['amount'],
            'method' => $payment->method,
            'reason' => $data['reason'] ?? null,
            'status' => 'Processed',
            'processed_by' => $request->user()?->name ?? 'Admin',
            'processed_at' => now(),
        ]);

        return back()->with('success', 'Payment refund recorded.');
    }
}
