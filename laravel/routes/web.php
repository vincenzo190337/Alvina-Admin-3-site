<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'app' => "ALVINA Commerce Admin",
        'status' => 'operational',
    ]);
});
