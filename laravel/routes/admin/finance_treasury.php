<?php

use App\Http\Controllers\Admin\AdminFinanceController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/finance', [AdminFinanceController::class, 'index'])->name('finance.index');
    Route::get('/finance/overview', [AdminFinanceController::class, 'overview'])->name('finance.overview');
    Route::get('/finance/transactions', [AdminFinanceController::class, 'transactions'])->name('finance.transactions');
    Route::post('/finance/transactions', [AdminFinanceController::class, 'storeTransaction'])->name('finance.transactions.store');
    Route::get('/finance/payments', [AdminFinanceController::class, 'payments'])->name('finance.payments');
    Route::get('/finance/payments/methods', [AdminFinanceController::class, 'paymentMethods'])->name('finance.payments.methods');
    Route::post('/finance/payments/methods', [AdminFinanceController::class, 'savePaymentMethod'])->name('finance.payments.methods.save');
    Route::get('/finance/payments/reconcile', [AdminFinanceController::class, 'reconcile'])->name('finance.payments.reconcile');
    Route::post('/finance/payments/{payment}/verify', [AdminFinanceController::class, 'verifyPayment'])->name('finance.payments.verify');
    Route::post('/finance/payments/{payment}/refund', [AdminFinanceController::class, 'storeRefund'])->name('finance.refunds.store');
    Route::get('/finance/payables-receivables', [AdminFinanceController::class, 'payablesReceivables'])->name('finance.payables-receivables');
    Route::get('/finance/refunds', [AdminFinanceController::class, 'refunds'])->name('finance.refunds');
    Route::get('/finance/cod-settlements', [AdminFinanceController::class, 'codSettlements'])->name('finance.cod-settlements');
    Route::get('/finance/advances', [AdminFinanceController::class, 'advances'])->name('finance.advances');
    Route::get('/finance/income', [AdminFinanceController::class, 'income'])->name('finance.income');
    Route::get('/finance/expenses', [AdminFinanceController::class, 'expenses'])->name('finance.expenses');
    Route::post('/finance/expenses', [AdminFinanceController::class, 'storeExpense'])->name('finance.expenses.store');
    Route::delete('/finance/expenses/{expense}', [AdminFinanceController::class, 'destroyExpense'])->name('finance.expenses.destroy');
    Route::get('/finance/expense-categories', [AdminFinanceController::class, 'expenseCategories'])->name('finance.expense-categories');
    Route::get('/finance/cash-banking', [AdminFinanceController::class, 'cashBanking'])->name('finance.cash-banking');
    Route::post('/finance/transfer', [AdminFinanceController::class, 'transferFunds'])->name('finance.transfer');
    Route::get('/finance/export', [AdminFinanceController::class, 'export'])->name('finance.export');
});
