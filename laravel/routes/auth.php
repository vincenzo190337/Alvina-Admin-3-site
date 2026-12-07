<?php

use App\Http\Controllers\Admin\AdminAuthController;
use App\Http\Controllers\Web\CustomerAuthController;
use Illuminate\Support\Facades\Route;

// Admin & Staff Authentication Routes
Route::prefix('admin')->as('admin.')->group(function (): void {
    Route::middleware('guest:web')->group(function (): void {
        Route::get('/login', [AdminAuthController::class, 'showLogin'])->name('login');
        Route::post('/login', [AdminAuthController::class, 'login'])->name('login.submit');
        Route::get('/forgot-password', [AdminAuthController::class, 'showForgotPassword'])->name('password.request');
        Route::post('/forgot-password', [AdminAuthController::class, 'sendResetToken'])->name('password.email');
        Route::get('/reset-password/{token}', [AdminAuthController::class, 'showResetPassword'])->name('password.reset');
        Route::post('/reset-password', [AdminAuthController::class, 'resetPassword'])->name('password.update');
    });

    Route::middleware(['admin.guard'])->group(function (): void {
        Route::get('/2fa-challenge', [AdminAuthController::class, 'showTwoFactorChallenge'])->name('2fa.challenge');
        Route::post('/2fa-challenge', [AdminAuthController::class, 'verifyTwoFactor'])->name('2fa.verify');
        Route::post('/logout', [AdminAuthController::class, 'logout'])->name('logout');
    });
});

// Storefront Customer Auth & OTP (60s Cooldown)
Route::middleware(['maintenance.guard:website'])->group(function (): void {
    Route::get('/login', [CustomerAuthController::class, 'showLogin'])->name('customer.login');
    Route::post('/login', [CustomerAuthController::class, 'login'])->middleware('blocklist.check')->name('customer.login.submit');
    Route::get('/register', [CustomerAuthController::class, 'showRegister'])->name('customer.register');
    Route::post('/register', [CustomerAuthController::class, 'register'])->middleware('blocklist.check')->name('customer.register.submit');
    Route::get('/forgot-password', [CustomerAuthController::class, 'showForgotPassword'])->name('customer.password.request');
    Route::post('/forgot-password', [CustomerAuthController::class, 'resetPasswordWithOtp'])->middleware('blocklist.check')->name('customer.password.reset');
    Route::post('/otp/send', [CustomerAuthController::class, 'sendOtp'])->middleware('blocklist.check')->name('customer.otp.send');
    Route::post('/otp/verify', [CustomerAuthController::class, 'verifyOtp'])->name('customer.otp.verify');
    Route::post('/logout', [CustomerAuthController::class, 'logout'])->name('customer.logout');

    Route::middleware('auth:customer')->group(function (): void {
        Route::get('/account', [CustomerAuthController::class, 'account'])->name('customer.account');
        Route::post('/account/profile', [CustomerAuthController::class, 'updateProfile'])->name('customer.profile.update');
        Route::post('/account/password', [CustomerAuthController::class, 'changePassword'])->name('customer.password.change');
    });
});
