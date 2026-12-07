<?php

use App\Http\Controllers\Admin\AdminWebsiteController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/website/catalog', [AdminWebsiteController::class, 'catalog'])->name('website.catalog');
    Route::post('/website/catalog/{product}/visibility', [AdminWebsiteController::class, 'toggleProductVisibility'])->name('website.catalog.visibility');
    Route::post('/website/catalog/bulk-visibility', [AdminWebsiteController::class, 'bulkVisibility'])->name('website.catalog.bulk-visibility');
    Route::get('/website/collections', [AdminWebsiteController::class, 'collections'])->name('website.collections');
    Route::post('/website/collections', [AdminWebsiteController::class, 'storeCollection'])->name('website.collections.store');
    Route::patch('/website/collections/{collection}', [AdminWebsiteController::class, 'updateCollection'])->name('website.collections.update');
    Route::delete('/website/collections/{collection}', [AdminWebsiteController::class, 'destroyCollection'])->name('website.collections.destroy');
    Route::get('/website/shop-the-look', [AdminWebsiteController::class, 'shopTheLook'])->name('website.lookbook');
    Route::post('/website/shop-the-look', [AdminWebsiteController::class, 'storeLook'])->name('website.lookbook.store');
    Route::delete('/website/shop-the-look/{id}', [AdminWebsiteController::class, 'destroyLook'])->name('website.lookbook.destroy');
    Route::get('/website/coupons-offers', [AdminWebsiteController::class, 'couponsOffers'])->name('website.offers');
    Route::post('/website/coupons-offers', [AdminWebsiteController::class, 'storeOffer'])->name('website.offers.store');
    Route::post('/website/coupons-offers/{coupon}/toggle', [AdminWebsiteController::class, 'toggleOffer'])->name('website.offers.toggle');
    Route::get('/website/loyalty', [AdminWebsiteController::class, 'loyalty'])->name('website.loyalty');
    Route::post('/website/loyalty/config', [AdminWebsiteController::class, 'saveLoyaltyConfig'])->name('website.loyalty.config');
    Route::post('/website/loyalty/adjust', [AdminWebsiteController::class, 'adjustLoyaltyPoints'])->name('website.loyalty.adjust');
    Route::get('/website/affiliates', [AdminWebsiteController::class, 'affiliates'])->name('website.affiliates');
    Route::post('/website/affiliates/{customer}/approve', [AdminWebsiteController::class, 'approveAffiliate'])->name('website.affiliates.approve');
    Route::post('/website/affiliates/payout', [AdminWebsiteController::class, 'payoutAffiliate'])->name('website.affiliates.payout');
    Route::post('/website/affiliates/config', [AdminWebsiteController::class, 'saveAffiliateConfig'])->name('website.affiliates.config');
});
