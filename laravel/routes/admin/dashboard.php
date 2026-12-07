<?php

use App\Http\Controllers\Admin\AdminDashboardController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard.home');
    Route::get('/dashboard/analytics', [AdminDashboardController::class, 'analytics'])->name('dashboard.analytics');
    Route::get('/dashboard/sales-summary', [AdminDashboardController::class, 'salesSummary'])->name('dashboard.sales');
    Route::get('/dashboard/division-pulse', [AdminDashboardController::class, 'divisionPulse'])->name('dashboard.division-pulse');
    Route::get('/dashboard/live-activity', [AdminDashboardController::class, 'liveActivity'])->name('dashboard.activity');
    Route::get('/dashboard/alerts', [AdminDashboardController::class, 'alerts'])->name('dashboard.alerts');
    Route::get('/dashboard/low-stock', [AdminDashboardController::class, 'lowStock'])->name('dashboard.low-stock');
    Route::get('/dashboard/pending-queues', [AdminDashboardController::class, 'pendingQueues'])->name('dashboard.pending-queues');
    Route::get('/dashboard/export-summary', [AdminDashboardController::class, 'exportSummary'])->name('dashboard.export');
    Route::post('/dashboard/quick-note', [AdminDashboardController::class, 'storeQuickNote'])->name('dashboard.quick-note');
    Route::post('/dashboard/refresh-kpis', [AdminDashboardController::class, 'refreshKpis'])->name('dashboard.refresh');
});
