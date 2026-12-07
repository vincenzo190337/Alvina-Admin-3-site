<?php

use App\Http\Controllers\Admin\AdminDivisionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    // Dress Division
    Route::get('/divisions/dress', [AdminDivisionController::class, 'dressOverview'])->name('divisions.dress.overview');
    Route::get('/divisions/dress/products', [AdminDivisionController::class, 'dressProducts'])->name('divisions.dress.products');
    Route::get('/divisions/dress/categories', [AdminDivisionController::class, 'dressCategories'])->name('divisions.dress.categories');
    Route::get('/divisions/dress/header-banners', [AdminDivisionController::class, 'dressBanners'])->name('divisions.dress.banners');
    Route::post('/divisions/dress/header-banners', [AdminDivisionController::class, 'saveDressBanners'])->name('divisions.dress.banners.save');
    Route::get('/divisions/dress/offers-reviews', [AdminDivisionController::class, 'dressOffersReviews'])->name('divisions.dress.offers-reviews');
    Route::post('/divisions/dress/settings', [AdminDivisionController::class, 'saveDressSettings'])->name('divisions.dress.settings.save');

    // Skincare Division
    Route::get('/divisions/skincare', [AdminDivisionController::class, 'skincareOverview'])->name('divisions.skincare.overview');
    Route::get('/divisions/skincare/products', [AdminDivisionController::class, 'skincareProducts'])->name('divisions.skincare.products');
    Route::get('/divisions/skincare/categories', [AdminDivisionController::class, 'skincareCategories'])->name('divisions.skincare.categories');
    Route::get('/divisions/skincare/header-banners', [AdminDivisionController::class, 'skincareBanners'])->name('divisions.skincare.banners');
    Route::post('/divisions/skincare/header-banners', [AdminDivisionController::class, 'saveSkincareBanners'])->name('divisions.skincare.banners.save');
    Route::get('/divisions/skincare/offers-reviews', [AdminDivisionController::class, 'skincareOffersReviews'])->name('divisions.skincare.offers-reviews');
    Route::post('/divisions/skincare/settings', [AdminDivisionController::class, 'saveSkincareSettings'])->name('divisions.skincare.settings.save');
});
