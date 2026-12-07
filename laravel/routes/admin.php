<?php

use Illuminate\Support\Facades\Route;

/**
 * ALVINA ERP - Master Admin Route Index
 * All 25 modular admin route files live under routes/admin/*.php and are loaded automatically
 * inside the 'admin' prefix and 'admin.' route name namespace by bootstrap/app.php.
 */

Route::get('/health', fn () => response()->json(['status' => 'ok', 'scope' => 'admin']))->name('health');
