<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationRecord;
use Illuminate\Http\JsonResponse;

class NotificationApiController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'unreadCount' => NotificationRecord::where('status', '!=', 'Read')->count(),
            'items' => NotificationRecord::latest()->take(30)->get(),
        ]);
    }

    public function markRead(NotificationRecord $notification): JsonResponse
    {
        $notification->update(['status' => 'Read', 'read_at' => now()]);

        return response()->json(['ok' => true]);
    }
}
