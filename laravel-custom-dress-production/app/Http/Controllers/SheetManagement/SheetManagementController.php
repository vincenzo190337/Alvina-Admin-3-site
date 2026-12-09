<?php

namespace App\Http\Controllers\SheetManagement;

use App\Http\Controllers\Controller;
use App\Models\SheetManagement\SmConflict;
use App\Models\SheetManagement\SmGoogleAccount;
use App\Models\SheetManagement\SmPermission;
use App\Models\SheetManagement\SmSpreadsheet;
use App\Models\SheetManagement\SmSyncHistory;
use App\Models\SheetManagement\SmWorksheet;
use App\Models\SheetManagement\SmWorksheetRow;
use App\Services\SheetManagement\GoogleSheetsSyncService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SheetManagementController extends Controller
{
    public function state(Request $request)
    {
        return response()->json([
            'ok' => true,
            'googleAccounts' => SmGoogleAccount::all(),
            'spreadsheets' => SmSpreadsheet::with('worksheets')->get(),
            'permissions' => SmPermission::all(),
            'syncHistories' => SmSyncHistory::latest()->limit(100)->get(),
            'conflicts' => SmConflict::latest()->get(),
        ]);
    }

    public function upsertRow(Request $request, SmSpreadsheet $spreadsheet)
    {
        abort_unless(Gate::allows('allowsSpreadsheetAction', [$spreadsheet, 'edit']), 403);
        $data = $request->validate([
            'worksheet_id' => 'required|exists:sm_worksheets,id',
            'cells' => 'required|array',
        ]);

        $ws = SmWorksheet::where('spreadsheet_id', $spreadsheet->id)->findOrFail($data['worksheet_id']);
        $row = SmWorksheetRow::create([
            'worksheet_id' => $ws->id,
            'row_number' => $ws->rows()->count() + 1,
            'cells' => $data['cells'],
            'source' => 'Dashboard',
            'sync_status' => 'Pending Push',
            'updated_by' => $request->user()?->name ?? 'Admin',
        ]);

        return response()->json(['ok' => true, 'row' => $row]);
    }

    public function runSync(Request $request, GoogleSheetsSyncService $syncService)
    {
        $data = $request->validate([
            'spreadsheet_id' => 'required|exists:sm_spreadsheets,id',
            'direction' => 'required|in:Two-Way,Sheet → Dashboard,Dashboard → Sheet',
        ]);
        $spreadsheet = SmSpreadsheet::findOrFail($data['spreadsheet_id']);
        abort_unless(Gate::allows('allowsSpreadsheetAction', [$spreadsheet, 'manage_sync']), 403);

        $history = $syncService->syncSpreadsheet(
            $spreadsheet,
            $data['direction'],
            $request->user()?->name ?? 'Admin'
        );

        return response()->json(['ok' => true, 'history' => $history]);
    }
}
