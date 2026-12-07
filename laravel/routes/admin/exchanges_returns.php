<?php

use App\Http\Controllers\Admin\AdminExchangeReturnController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/exchanges', [AdminExchangeReturnController::class, 'index'])->name('exchanges.index');
    Route::get('/exchanges/create', [AdminExchangeReturnController::class, 'create'])->name('exchanges.create');
    Route::post('/exchanges', [AdminExchangeReturnController::class, 'store'])->name('exchanges.store');
    Route::get('/exchanges/policy', [AdminExchangeReturnController::class, 'policy'])->name('exchanges.policy');
    Route::post('/exchanges/policy', [AdminExchangeReturnController::class, 'savePolicy'])->name('exchanges.policy.save');
    Route::get('/exchanges/{exchange}', [AdminExchangeReturnController::class, 'show'])->name('exchanges.show');
    Route::patch('/exchanges/{exchange}/status', [AdminExchangeReturnController::class, 'updateStatus'])->name('exchanges.status');
    Route::post('/exchanges/{exchange}/receive-accept', [AdminExchangeReturnController::class, 'receiveAccept'])->name('exchanges.receive-accept');
    Route::post('/exchanges/{exchange}/inspect', [AdminExchangeReturnController::class, 'inspect'])->name('exchanges.inspect');
    Route::post('/exchanges/{exchange}/dispatch-replacement', [AdminExchangeReturnController::class, 'dispatchReplacement'])->name('exchanges.dispatch');

    Route::get('/returns', [AdminExchangeReturnController::class, 'returnsIndex'])->name('returns.index');
    Route::post('/returns', [AdminExchangeReturnController::class, 'storeReturn'])->name('returns.store');
    Route::post('/returns/{order}/approve', [AdminExchangeReturnController::class, 'approveReturn'])->name('returns.approve');
    Route::post('/returns/{order}/restock', [AdminExchangeReturnController::class, 'restockReturn'])->name('returns.restock');
    Route::get('/returns/inventory-history', [AdminExchangeReturnController::class, 'inventoryHistory'])->name('returns.inventory-history');
    Route::get('/returns/export', [AdminExchangeReturnController::class, 'exportReturns'])->name('returns.export');
});
