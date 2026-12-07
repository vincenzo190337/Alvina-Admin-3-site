<?php

use App\Http\Controllers\Admin\AdminPurchaseController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin', 'module.enabled:purchases_suppliers'])->group(function (): void {
    Route::get('/purchases', [AdminPurchaseController::class, 'index'])->name('purchases.index');
    Route::get('/purchases/create', [AdminPurchaseController::class, 'create'])->name('purchases.create');
    Route::post('/purchases', [AdminPurchaseController::class, 'storePurchase'])->name('purchases.store');
    Route::get('/purchases/export', [AdminPurchaseController::class, 'export'])->name('purchases.export');
    Route::get('/purchases/returns', [AdminPurchaseController::class, 'returnsIndex'])->name('purchases.returns');
    Route::post('/purchases/returns', [AdminPurchaseController::class, 'storeReturn'])->name('purchases.returns.store');
    Route::get('/purchases/suppliers', [AdminPurchaseController::class, 'suppliersIndex'])->name('purchases.suppliers');
    Route::post('/purchases/suppliers', [AdminPurchaseController::class, 'storeSupplier'])->name('purchases.suppliers.store');
    Route::patch('/purchases/suppliers/{supplier}', [AdminPurchaseController::class, 'updateSupplier'])->name('purchases.suppliers.update');
    Route::delete('/purchases/suppliers/{supplier}', [AdminPurchaseController::class, 'destroySupplier'])->name('purchases.suppliers.destroy');
    Route::get('/purchases/suppliers/{supplier}/ledger', [AdminPurchaseController::class, 'supplierLedger'])->name('purchases.suppliers.ledger');
    Route::get('/purchases/{purchase}', [AdminPurchaseController::class, 'show'])->name('purchases.show');
    Route::post('/purchases/{purchase}/receive', [AdminPurchaseController::class, 'receive'])->name('purchases.receive');
    Route::post('/purchases/{purchase}/payment', [AdminPurchaseController::class, 'recordPayment'])->name('purchases.payment');
    Route::delete('/purchases/{purchase}', [AdminPurchaseController::class, 'destroy'])->name('purchases.destroy');
});
