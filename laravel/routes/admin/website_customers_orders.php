<?php

use App\Http\Controllers\Admin\AdminWebsiteController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/website/orders', [AdminWebsiteController::class, 'orders'])->name('website.orders');
    Route::get('/website/orders/export', [AdminWebsiteController::class, 'exportOrders'])->name('website.orders.export');
    Route::get('/website/orders/{order}', [AdminWebsiteController::class, 'orderDetail'])->name('website.orders.show');
    Route::patch('/website/orders/{order}/status', [AdminWebsiteController::class, 'updateOrderStatus'])->name('website.orders.status');
    Route::get('/website/customers', [AdminWebsiteController::class, 'customers'])->name('website.customers');
    Route::get('/website/customers/{customer}', [AdminWebsiteController::class, 'customerDetail'])->name('website.customers.show');
    Route::post('/website/customers/{customer}/toggle-block', [AdminWebsiteController::class, 'toggleCustomerBlock'])->name('website.customers.toggle-block');
    Route::get('/website/carts-wishlists', [AdminWebsiteController::class, 'cartsWishlists'])->name('website.carts');
    Route::post('/website/carts/{cart}/remind', [AdminWebsiteController::class, 'remindAbandonedCart'])->name('website.carts.remind');
    Route::delete('/website/carts/{cart}', [AdminWebsiteController::class, 'deleteAbandonedCart'])->name('website.carts.destroy');
    Route::get('/website/feedback', [AdminWebsiteController::class, 'feedback'])->name('website.feedback');
    Route::post('/website/feedback/{feedback}/resolve', [AdminWebsiteController::class, 'resolveFeedback'])->name('website.feedback.resolve');
    Route::get('/website/messages', [AdminWebsiteController::class, 'messages'])->name('website.messages');
    Route::post('/website/messages/{ticket}/reply', [AdminWebsiteController::class, 'replyMessage'])->name('website.messages.reply');
    Route::get('/website/reviews', [AdminWebsiteController::class, 'reviews'])->name('website.reviews');
    Route::patch('/website/reviews/{review}/moderate', [AdminWebsiteController::class, 'moderateReview'])->name('website.reviews.moderate');
    Route::delete('/website/reviews/{review}', [AdminWebsiteController::class, 'deleteReview'])->name('website.reviews.destroy');
});
