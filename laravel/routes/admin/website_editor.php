<?php

use App\Http\Controllers\Admin\AdminWebsiteController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/website/branding', [AdminWebsiteController::class, 'branding'])->name('website.branding');
    Route::post('/website/branding', [AdminWebsiteController::class, 'saveBranding'])->name('website.branding.save');
    Route::get('/website/banners', [AdminWebsiteController::class, 'banners'])->name('website.banners');
    Route::post('/website/banners', [AdminWebsiteController::class, 'saveBanners'])->name('website.banners.save');
    Route::delete('/website/banners/{index}', [AdminWebsiteController::class, 'deleteBanner'])->name('website.banners.destroy');
    Route::get('/website/pages', [AdminWebsiteController::class, 'contentPages'])->name('website.pages');
    Route::post('/website/pages', [AdminWebsiteController::class, 'saveContentPage'])->name('website.pages.save');
    Route::delete('/website/pages/{slug}', [AdminWebsiteController::class, 'deleteContentPage'])->name('website.pages.destroy');
    Route::get('/website/seo', [AdminWebsiteController::class, 'seo'])->name('website.seo');
    Route::post('/website/seo', [AdminWebsiteController::class, 'saveSeo'])->name('website.seo.save');
    Route::get('/website/search-logs', [AdminWebsiteController::class, 'searchLogs'])->name('website.search-logs');
    Route::delete('/website/search-logs/clear', [AdminWebsiteController::class, 'clearSearchLogs'])->name('website.search-logs.clear');
    Route::get('/website/analytics', [AdminWebsiteController::class, 'analytics'])->name('website.analytics');
    Route::post('/website/tracking', [AdminWebsiteController::class, 'saveTracking'])->name('website.tracking.save');
    Route::get('/website/settings', [AdminWebsiteController::class, 'websiteSettings'])->name('website.settings');
    Route::post('/website/settings', [AdminWebsiteController::class, 'saveWebsiteSettings'])->name('website.settings.save');
    Route::get('/website/subscribers', [AdminWebsiteController::class, 'subscribers'])->name('website.subscribers');
    Route::post('/website/subscribers', [AdminWebsiteController::class, 'addSubscriber'])->name('website.subscribers.store');
    Route::get('/website/subscribers/export', [AdminWebsiteController::class, 'exportSubscribers'])->name('website.subscribers.export');
    Route::delete('/website/subscribers/{email}', [AdminWebsiteController::class, 'deleteSubscriber'])->name('website.subscribers.destroy');
    Route::get('/website/notifications', [AdminWebsiteController::class, 'websiteNotifications'])->name('website.notifications');
    Route::post('/website/notifications', [AdminWebsiteController::class, 'saveWebsiteNotifications'])->name('website.notifications.save');
    Route::get('/website/payment-delivery', [AdminWebsiteController::class, 'paymentDeliveryHub'])->name('website.payment-delivery');
    Route::post('/website/payment-delivery', [AdminWebsiteController::class, 'savePaymentDeliveryHub'])->name('website.payment-delivery.save');
});
