<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'app' => "ALVINA Women's Collection ERP Backend",
        'status' => 'operational',
        'version' => '4.5.0',
    ]);
});
