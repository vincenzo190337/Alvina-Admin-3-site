<?php

use App\Http\Controllers\Admin\AdminProductController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/products', [AdminProductController::class, 'index'])->name('products.index');
    Route::get('/products/create', [AdminProductController::class, 'create'])->name('products.create');
    Route::post('/products', [AdminProductController::class, 'store'])->name('products.store');
    Route::get('/products/export', [AdminProductController::class, 'export'])->name('products.export');
    Route::post('/products/import', [AdminProductController::class, 'import'])->name('products.import');
    Route::post('/products/bulk-action', [AdminProductController::class, 'bulkAction'])->name('products.bulk');
    Route::get('/products/categories', [AdminProductController::class, 'categories'])->name('products.categories');
    Route::post('/products/categories', [AdminProductController::class, 'storeCategory'])->name('products.categories.store');
    Route::patch('/products/categories/{category}', [AdminProductController::class, 'updateCategory'])->name('products.categories.update');
    Route::delete('/products/categories/{category}', [AdminProductController::class, 'destroyCategory'])->name('products.categories.destroy');
    Route::post('/products/collections', [AdminProductController::class, 'storeCollection'])->name('products.collections.store');
    Route::get('/products/variants-sizes', [AdminProductController::class, 'variantsSizes'])->name('products.variants');
    Route::post('/products/variants-sizes', [AdminProductController::class, 'saveVariantsSizes'])->name('products.variants.save');
    Route::get('/products/bundles-attributes', [AdminProductController::class, 'bundlesAttributes'])->name('products.bundles');
    Route::post('/products/bundles-attributes', [AdminProductController::class, 'saveBundlesAttributes'])->name('products.bundles.save');
    Route::get('/products/size-guides', [AdminProductController::class, 'sizeGuides'])->name('products.size-guides');
    Route::post('/products/size-guides', [AdminProductController::class, 'saveSizeGuide'])->name('products.size-guides.save');
    Route::get('/products/price-history', [AdminProductController::class, 'priceHistory'])->name('products.price-history');
    Route::get('/products/barcodes', [AdminProductController::class, 'barcodes'])->name('products.barcodes');
    Route::get('/products/reviews', [AdminProductController::class, 'reviews'])->name('products.reviews');
    Route::patch('/products/reviews/{review}', [AdminProductController::class, 'moderateReview'])->name('products.reviews.moderate');
    Route::get('/products/{product}', [AdminProductController::class, 'show'])->name('products.show');
    Route::get('/products/{product}/edit', [AdminProductController::class, 'edit'])->name('products.edit');
    Route::patch('/products/{product}', [AdminProductController::class, 'update'])->name('products.update');
    Route::delete('/products/{product}', [AdminProductController::class, 'destroy'])->name('products.destroy');
    Route::post('/products/{product}/duplicate', [AdminProductController::class, 'duplicate'])->name('products.duplicate');
    Route::post('/products/{product}/toggle-status', [AdminProductController::class, 'toggleStatus'])->name('products.toggle-status');
});
