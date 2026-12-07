<?php

use App\Http\Controllers\Admin\AdminReportsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/reports', [AdminReportsController::class, 'overview'])->name('reports.index');
    Route::get('/reports/business-overview', [AdminReportsController::class, 'overview'])->name('reports.overview');
    Route::get('/reports/sales-orders', [AdminReportsController::class, 'salesOrders'])->name('reports.sales');
    Route::get('/reports/finance', [AdminReportsController::class, 'finance'])->name('reports.finance');
    Route::get('/reports/products-inventory', [AdminReportsController::class, 'productsInventory'])->name('reports.products');
    Route::get('/reports/customers-growth', [AdminReportsController::class, 'customersGrowth'])->name('reports.customers');
    Route::get('/reports/operations', [AdminReportsController::class, 'operations'])->name('reports.operations');
    Route::get('/reports/beauty-parlour', [AdminReportsController::class, 'beautyParlour'])->name('reports.parlour');
    Route::get('/reports/finance/daily-cashbook', [AdminReportsController::class, 'financeSubReport'])->defaults('subReport', 'daily_cashbook')->name('reports.finance.cashbook');
    Route::get('/reports/finance/profit-loss', [AdminReportsController::class, 'financeSubReport'])->defaults('subReport', 'profit_loss')->name('reports.finance.pnl');
    Route::get('/reports/finance/courier-cod', [AdminReportsController::class, 'financeSubReport'])->defaults('subReport', 'courier_cod')->name('reports.finance.courier-cod');
    Route::get('/reports/finance/tax-summary', [AdminReportsController::class, 'financeSubReport'])->defaults('subReport', 'tax_summary')->name('reports.finance.tax');
    Route::get('/reports/export/{reportType}', [AdminReportsController::class, 'exportReport'])->name('reports.export');
    Route::get('/reports/print/{reportType}', [AdminReportsController::class, 'printReport'])->name('reports.print');
});
