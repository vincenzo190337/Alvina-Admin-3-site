<?php

use App\Http\Controllers\Admin\AdminOrderController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/orders', [AdminOrderController::class, 'index'])->name('orders.index');
    Route::get('/orders/create', [AdminOrderController::class, 'create'])->name('orders.create');
    Route::post('/orders', [AdminOrderController::class, 'store'])->name('orders.store');
    Route::get('/orders/preorders', [AdminOrderController::class, 'preorders'])->name('orders.preorders');
    Route::get('/orders/sources', [AdminOrderController::class, 'sources'])->name('orders.sources');
    Route::get('/orders/abandoned-carts', [AdminOrderController::class, 'abandonedCarts'])->name('orders.abandoned-carts');
    Route::get('/orders/trash', [AdminOrderController::class, 'trash'])->name('orders.trash');
    Route::get('/orders/audit-history', [AdminOrderController::class, 'auditHistory'])->name('orders.audit-history');
    Route::get('/orders/manual-template', [AdminOrderController::class, 'manualTemplate'])->name('orders.manual-template');
    Route::post('/orders/manual-template', [AdminOrderController::class, 'saveManualTemplate'])->name('orders.manual-template.save');
    Route::get('/orders/export', [AdminOrderController::class, 'export'])->name('orders.export');
    Route::post('/orders/bulk-status', [AdminOrderController::class, 'bulkStatus'])->name('orders.bulk-status');
    Route::post('/orders/bulk-courier', [AdminOrderController::class, 'bulkCourier'])->name('orders.bulk-courier');
    Route::post('/orders/bulk-delete', [AdminOrderController::class, 'bulkDelete'])->name('orders.bulk-delete');
    Route::get('/orders/exchanges', [AdminOrderController::class, 'exchanges'])->name('orders.exchanges');
    Route::post('/orders/exchanges', [AdminOrderController::class, 'storeExchange'])->name('orders.exchanges.store');
    Route::get('/orders/{order}', [AdminOrderController::class, 'show'])->name('orders.show');
    Route::get('/orders/{order}/edit', [AdminOrderController::class, 'edit'])->name('orders.edit');
    Route::patch('/orders/{order}', [AdminOrderController::class, 'update'])->name('orders.update');
    Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus'])->name('orders.status');
    Route::post('/orders/{order}/note', [AdminOrderController::class, 'addNote'])->name('orders.note');
    Route::post('/orders/{order}/verify-payment', [AdminOrderController::class, 'verifyPayment'])->name('orders.verify-payment');
    Route::get('/orders/{order}/invoice', [AdminOrderController::class, 'invoice'])->name('orders.invoice');
    Route::get('/orders/{order}/label', [AdminOrderController::class, 'label'])->name('orders.label');
    Route::delete('/orders/{order}', [AdminOrderController::class, 'destroy'])->name('orders.destroy');
    Route::post('/orders/{id}/restore', [AdminOrderController::class, 'restore'])->name('orders.restore');
    Route::delete('/orders/{id}/purge', [AdminOrderController::class, 'purge'])->name('orders.purge');
});
