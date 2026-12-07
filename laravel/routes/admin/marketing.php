<?php

use App\Http\Controllers\Admin\AdminMarketingController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/marketing', [AdminMarketingController::class, 'index'])->name('marketing.index');
    Route::get('/marketing/dashboard', [AdminMarketingController::class, 'dashboard'])->name('marketing.dashboard');
    Route::get('/marketing/campaigns', [AdminMarketingController::class, 'campaigns'])->name('marketing.campaigns');
    Route::post('/marketing/campaigns', [AdminMarketingController::class, 'storeCampaign'])->name('marketing.campaigns.store');
    Route::post('/marketing/campaigns/{campaign}/toggle', [AdminMarketingController::class, 'toggleCampaign'])->name('marketing.campaigns.toggle');
    Route::get('/marketing/coupons', [AdminMarketingController::class, 'coupons'])->name('marketing.coupons');
    Route::post('/marketing/coupons', [AdminMarketingController::class, 'storeCoupon'])->name('marketing.coupons.store');
    Route::post('/marketing/coupons/{coupon}/toggle', [AdminMarketingController::class, 'toggleCoupon'])->name('marketing.coupons.toggle');
    Route::delete('/marketing/coupons/{coupon}', [AdminMarketingController::class, 'destroyCoupon'])->name('marketing.coupons.destroy');
    Route::get('/marketing/flash-sales', [AdminMarketingController::class, 'flashSales'])->name('marketing.flash-sales');
    Route::post('/marketing/flash-sales', [AdminMarketingController::class, 'storeFlashSale'])->name('marketing.flash-sales.store');
    Route::get('/marketing/gift-cards', [AdminMarketingController::class, 'giftCards'])->name('marketing.gift-cards');
    Route::get('/marketing/automations', [AdminMarketingController::class, 'automations'])->name('marketing.automations');
    Route::post('/marketing/automations', [AdminMarketingController::class, 'saveAutomations'])->name('marketing.automations.save');
    Route::get('/marketing/audiences', [AdminMarketingController::class, 'audiences'])->name('marketing.audiences');
    Route::get('/marketing/newsletter', [AdminMarketingController::class, 'newsletter'])->name('marketing.newsletter');
    Route::post('/marketing/send', [AdminMarketingController::class, 'sendCampaign'])->name('marketing.send');
    Route::get('/marketing/ads-channels', [AdminMarketingController::class, 'adsChannels'])->name('marketing.ads');
    Route::get('/marketing/calendar', [AdminMarketingController::class, 'calendar'])->name('marketing.calendar');
    Route::get('/marketing/reports', [AdminMarketingController::class, 'reports'])->name('marketing.reports');
});
