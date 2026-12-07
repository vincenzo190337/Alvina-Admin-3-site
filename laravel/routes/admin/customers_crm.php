<?php

use App\Http\Controllers\Admin\AdminCustomerController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/customers', [AdminCustomerController::class, 'index'])->name('customers.index');
    Route::post('/customers', [AdminCustomerController::class, 'store'])->name('customers.store');
    Route::get('/customers/segments', [AdminCustomerController::class, 'segments'])->name('customers.segments');
    Route::post('/customers/segments', [AdminCustomerController::class, 'storeSegment'])->name('customers.segments.store');
    Route::delete('/customers/segments/{segment}', [AdminCustomerController::class, 'destroySegment'])->name('customers.segments.destroy');
    Route::get('/customers/tags', [AdminCustomerController::class, 'tags'])->name('customers.tags');
    Route::post('/customers/tags', [AdminCustomerController::class, 'storeTag'])->name('customers.tags.store');
    Route::delete('/customers/tags/{tag}', [AdminCustomerController::class, 'destroyTag'])->name('customers.tags.destroy');
    Route::get('/customers/notes-feedback', [AdminCustomerController::class, 'notesFeedback'])->name('customers.notes-feedback');
    Route::post('/customers/notes', [AdminCustomerController::class, 'storeNote'])->name('customers.notes.store');
    Route::get('/customers/reviews', [AdminCustomerController::class, 'reviews'])->name('customers.reviews');
    Route::get('/customers/discounts-references', [AdminCustomerController::class, 'discountsReferences'])->name('customers.discounts-references');
    Route::get('/customers/blocklist', [AdminCustomerController::class, 'blocklist'])->name('customers.blocklist');
    Route::post('/customers/blocklist', [AdminCustomerController::class, 'storeBlockRule'])->name('customers.blocklist.store');
    Route::delete('/customers/blocklist/{rule}', [AdminCustomerController::class, 'destroyBlockRule'])->name('customers.blocklist.destroy');
    Route::get('/customers/fraud-check', [AdminCustomerController::class, 'fraudHistory'])->name('customers.fraud');
    Route::post('/customers/import', [AdminCustomerController::class, 'import'])->name('customers.import');
    Route::get('/customers/export', [AdminCustomerController::class, 'export'])->name('customers.export');

    Route::middleware('module.enabled:loyalty')->group(function (): void {
        Route::get('/customers/loyalty', [AdminCustomerController::class, 'loyalty'])->name('customers.loyalty');
        Route::post('/customers/loyalty/adjust', [AdminCustomerController::class, 'adjustLoyalty'])->name('customers.loyalty.adjust');
    });

    Route::middleware('module.enabled:referrals')->group(function (): void {
        Route::get('/customers/referrals', [AdminCustomerController::class, 'referrals'])->name('customers.referrals');
        Route::post('/customers/referrals/payout', [AdminCustomerController::class, 'payoutReferral'])->name('customers.referrals.payout');
    });

    Route::get('/customers/{customer}', [AdminCustomerController::class, 'show'])->name('customers.show');
    Route::patch('/customers/{customer}', [AdminCustomerController::class, 'update'])->name('customers.update');
    Route::post('/customers/{customer}/toggle-block', [AdminCustomerController::class, 'toggleBlock'])->name('customers.toggle-block');
    Route::get('/customers/{customer}/orders', [AdminCustomerController::class, 'orderHistory'])->name('customers.orders');
});
