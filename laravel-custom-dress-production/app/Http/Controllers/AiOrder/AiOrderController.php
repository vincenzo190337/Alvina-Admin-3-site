<?php

namespace App\Http\Controllers\AiOrder;

use App\Http\Controllers\Controller;
use App\Models\AiOrder\AiOrderAuditLog;
use App\Models\AiOrder\AiOrderSession;
use App\Services\AiOrder\AiOrderExtractionService;
use Illuminate\Http\Request;

class AiOrderController extends Controller
{
    public function state()
    {
        return response()->json([
            'ok' => true,
            'sessions' => AiOrderSession::latest()->limit(50)->get(),
            'auditLogs' => AiOrderAuditLog::latest()->limit(100)->get(),
        ]);
    }

    public function analyze(Request $request, AiOrderExtractionService $service)
    {
        $data = $request->validate([
            'raw_input_text' => 'required|string|min:5',
        ]);
        $session = $service->extractFromRawText(
            $data['raw_input_text'],
            $request->user()?->name ?? 'Admin'
        );
        return response()->json(['ok' => true, 'session' => $session]);
    }

    public function generateInvoice(Request $request, AiOrderSession $session, AiOrderExtractionService $service)
    {
        $updated = $service->generateBill($session, $request->user()?->name ?? 'Admin');
        return response()->json(['ok' => true, 'session' => $updated]);
    }
}
