<?php

use App\Http\Controllers\Admin\AdminInventoryController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/inventory', [AdminInventoryController::class, 'overview'])->name('inventory.index');
    Route::get('/inventory/low-stock', [AdminInventoryController::class, 'lowStock'])->name('inventory.low-stock');
    Route::get('/inventory/ledger', [AdminInventoryController::class, 'ledger'])->name('inventory.ledger');
    Route::get('/inventory/adjustments', [AdminInventoryController::class, 'adjustments'])->name('inventory.adjustments');
    Route::post('/inventory/adjustments', [AdminInventoryController::class, 'storeAdjustment'])->name('inventory.adjustments.store');
    Route::get('/inventory/branches', [AdminInventoryController::class, 'branches'])->name('inventory.branches');
    Route::post('/inventory/branches', [AdminInventoryController::class, 'storeBranch'])->name('inventory.branches.store');
    Route::patch('/inventory/branches/{store}', [AdminInventoryController::class, 'updateBranch'])->name('inventory.branches.update');
    Route::get('/inventory/audits', [AdminInventoryController::class, 'audits'])->name('inventory.audits');
    Route::post('/inventory/audits', [AdminInventoryController::class, 'storeAudit'])->name('inventory.audits.store');
    Route::post('/inventory/bulk-reorder', [AdminInventoryController::class, 'bulkReorder'])->name('inventory.bulk-reorder');
    Route::get('/inventory/export', [AdminInventoryController::class, 'export'])->name('inventory.export');

    Route::middleware('module.enabled:multi_store')->group(function (): void {
        Route::get('/inventory/transfers', [AdminInventoryController::class, 'transfers'])->name('inventory.transfers');
        Route::post('/inventory/transfers', [AdminInventoryController::class, 'storeTransfer'])->name('inventory.transfers.store');
        Route::post('/inventory/transfers/{transfer}/dispatch', [AdminInventoryController::class, 'dispatchTransfer'])->name('inventory.transfers.dispatch');
        Route::post('/inventory/transfers/{transfer}/receive', [AdminInventoryController::class, 'receiveTransfer'])->name('inventory.transfers.receive');
    });
});
