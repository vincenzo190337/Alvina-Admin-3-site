<?php

use App\Http\Controllers\Admin\AdminShowroomController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin', 'module.enabled:showroom_pos'])->group(function (): void {
    Route::get('/showroom', [AdminShowroomController::class, 'index'])->name('showroom.index');
    Route::get('/showroom/terminal', [AdminShowroomController::class, 'terminal'])->name('showroom.terminal');
    Route::get('/showroom/sales', [AdminShowroomController::class, 'salesHistory'])->name('showroom.sales.index');
    Route::post('/showroom/sales', [AdminShowroomController::class, 'storeSale'])->name('showroom.sales.store');
    Route::get('/showroom/sales/{sale}', [AdminShowroomController::class, 'showSale'])->name('showroom.sales.show');
    Route::get('/showroom/sales/{sale}/receipt', [AdminShowroomController::class, 'receipt'])->name('showroom.sales.receipt');
    Route::post('/showroom/sales/hold', [AdminShowroomController::class, 'holdBill'])->name('showroom.sales.hold');
    Route::get('/showroom/held-bills', [AdminShowroomController::class, 'heldBills'])->name('showroom.held-bills');
    Route::post('/showroom/held-bills/{id}/resume', [AdminShowroomController::class, 'resumeHeldBill'])->name('showroom.held-bills.resume');
    Route::get('/showroom/exchanges', [AdminShowroomController::class, 'posExchanges'])->name('showroom.exchanges');
    Route::post('/showroom/exchanges', [AdminShowroomController::class, 'storePosExchange'])->name('showroom.exchanges.store');
    Route::get('/showroom/cashier-sessions', [AdminShowroomController::class, 'cashierSessions'])->name('showroom.cashier-sessions');
    Route::post('/showroom/cashier-sessions/open', [AdminShowroomController::class, 'openCashierSession'])->name('showroom.cashier-sessions.open');
    Route::post('/showroom/cashier-sessions/close', [AdminShowroomController::class, 'closeCashierSession'])->name('showroom.cashier-sessions.close');
    Route::post('/showroom/cashier-sessions/deposit-approve', [AdminShowroomController::class, 'approveDeposit'])->name('showroom.cashier-sessions.approve');
    Route::get('/showroom/inventory', [AdminShowroomController::class, 'showroomInventory'])->name('showroom.inventory');
    Route::get('/showroom/stock-requests', [AdminShowroomController::class, 'stockRequests'])->name('showroom.stock-requests');
    Route::post('/showroom/stock-requests', [AdminShowroomController::class, 'storeStockRequest'])->name('showroom.stock-requests.store');
    Route::get('/showroom/branches', [AdminShowroomController::class, 'branches'])->name('showroom.branches');
    Route::post('/showroom/branches', [AdminShowroomController::class, 'storeBranch'])->name('showroom.branches.store');
});
