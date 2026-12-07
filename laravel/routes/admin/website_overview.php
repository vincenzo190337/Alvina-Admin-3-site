<?php

use App\Http\Controllers\Admin\AdminWebsiteController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/website', [AdminWebsiteController::class, 'overview'])->name('website.overview');
    Route::get('/website/hub/{group}', [AdminWebsiteController::class, 'groupHub'])->name('website.hub');
    Route::get('/website/group/orders-customers', [AdminWebsiteController::class, 'groupOrdersCustomers'])->name('website.group.orders-customers');
    Route::get('/website/group/catalog-collections', [AdminWebsiteController::class, 'groupCatalogCollections'])->name('website.group.catalog-collections');
    Route::get('/website/group/offers-loyalty', [AdminWebsiteController::class, 'groupOffersLoyalty'])->name('website.group.offers-loyalty');
    Route::get('/website/group/design-content', [AdminWebsiteController::class, 'groupDesignContent'])->name('website.group.design-content');
    Route::get('/website/group/analytics-seo', [AdminWebsiteController::class, 'groupAnalyticsSeo'])->name('website.group.analytics-seo');
    Route::get('/website/group/settings-channels', [AdminWebsiteController::class, 'groupSettingsChannels'])->name('website.group.settings-channels');
    Route::get('/website/storefront-status', [AdminWebsiteController::class, 'storefrontStatus'])->name('website.status');
    Route::post('/website/storefront-toggle', [AdminWebsiteController::class, 'toggleStorefront'])->name('website.toggle');
    Route::post('/website/quick-publish', [AdminWebsiteController::class, 'quickPublish'])->name('website.quick-publish');
});
