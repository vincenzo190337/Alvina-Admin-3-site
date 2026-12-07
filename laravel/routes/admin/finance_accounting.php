<?php

use App\Http\Controllers\Admin\AdminFinanceController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin', 'module.enabled:accounting'])->group(function (): void {
    Route::get('/finance/accounting', [AdminFinanceController::class, 'accountingLedger'])->name('finance.accounting');
    Route::get('/finance/chart-of-accounts', [AdminFinanceController::class, 'chartOfAccounts'])->name('finance.accounts');
    Route::post('/finance/accounts', [AdminFinanceController::class, 'storeAccount'])->name('finance.accounts.store');
    Route::patch('/finance/accounts/{account}', [AdminFinanceController::class, 'updateAccount'])->name('finance.accounts.update');
    Route::get('/finance/journals', [AdminFinanceController::class, 'journals'])->name('finance.journals');
    Route::post('/finance/journals', [AdminFinanceController::class, 'storeJournal'])->name('finance.journals.store');
    Route::get('/finance/journals/{entry}', [AdminFinanceController::class, 'showJournal'])->name('finance.journals.show');
    Route::get('/finance/tax-rules', [AdminFinanceController::class, 'taxRules'])->name('finance.tax-rules');
    Route::post('/finance/tax-rules', [AdminFinanceController::class, 'storeTaxRule'])->name('finance.tax-rules.store');
    Route::delete('/finance/tax-rules/{rule}', [AdminFinanceController::class, 'destroyTaxRule'])->name('finance.tax-rules.destroy');
    Route::get('/finance/budgets', [AdminFinanceController::class, 'budgets'])->name('finance.budgets');
    Route::post('/finance/budgets', [AdminFinanceController::class, 'saveBudget'])->name('finance.budgets.save');
    Route::get('/finance/financial-statements', [AdminFinanceController::class, 'financialStatements'])->name('finance.statements');
});
