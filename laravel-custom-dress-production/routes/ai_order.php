<?php

use App\Http\Controllers\AiOrder\AiOrderController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| ALVINA AI Order & Automatic Billing Routes (Orders -> AI Order)
|--------------------------------------------------------------------------
*/
Route::middleware(['web', 'auth'])->prefix('admin/orders/ai-order')->group(function () {
    Route::get('/', [AiOrderController::class, 'state'])->name('ai_order.index');
    Route::post('/analyze', [AiOrderController::class, 'analyze'])->name('ai_order.analyze');
    Route::post('/sessions/{session}/invoice', [AiOrderController::class, 'generateInvoice'])->name('ai_order.invoice');
});
