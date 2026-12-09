<?php

namespace App\Services\SheetManagement;

use App\Models\SheetManagement\SmConflict;
use App\Models\SheetManagement\SmRowMapping;
use App\Models\SheetManagement\SmSpreadsheet;
use App\Models\SheetManagement\SmSyncHistory;
use App\Models\SheetManagement\SmWorksheetRow;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class GoogleSheetsSyncService
{
    public function syncSpreadsheet(
        SmSpreadsheet $spreadsheet,
        string $direction = 'Two-Way',
        string $actor = 'System',
        string $trigger = 'Manual'
    ): SmSyncHistory {
        $account = $spreadsheet->google_account_id
            ? \App\Models\SheetManagement\SmGoogleAccount::find($spreadsheet->google_account_id)
            : null;

        if (!$account || !$account->encrypted_access_token) {
            $spreadsheet->update(['sync_status' => 'Authorization Expired']);
            return SmSyncHistory::create([
                'spreadsheet_id' => $spreadsheet->id,
                'direction' => $direction,
                'trigger_source' => $trigger,
                'started_at' => now(),
                'completed_at' => now(),
                'error_count' => 1,
                'status' => 'Authorization Expired',
                'error_message' => 'Missing or expired Google OAuth token.',
                'actor' => $actor,
            ]);
        }

        $token = $account->encrypted_access_token;
        $startedAt = now();

        $metaRes = Http::withToken($token)->get(
            "https://sheets.googleapis.com/v4/spreadsheets/{$spreadsheet->google_spreadsheet_id}",
            ['fields' => 'properties(title),sheets(properties(sheetId,title))']
        );

        if ($metaRes->status() === 401) {
            $account->update(['status' => 'Token Expired']);
            $spreadsheet->update(['sync_status' => 'Authorization Expired']);
            return SmSyncHistory::create([
                'spreadsheet_id' => $spreadsheet->id,
                'direction' => $direction,
                'trigger_source' => $trigger,
                'started_at' => $startedAt,
                'completed_at' => now(),
                'error_count' => 1,
                'status' => 'Authorization Expired',
                'error_message' => 'Google API rejected OAuth token.',
                'actor' => $actor,
            ]);
        }

        $metaRes->throw();
        $tabs = collect($metaRes->json('sheets', []))->pluck('properties.title')->all();
        $created = 0;
        $updated = 0;
        $conflicts = 0;

        DB::transaction(function () use ($spreadsheet, $token, $tabs, $direction, $actor, &$created, &$updated, &$conflicts) {
            foreach ($tabs as $tabTitle) {
                $range = urlencode("'{$tabTitle}'!A1:Z2000");
                $valRes = Http::withToken($token)->get(
                    "https://sheets.googleapis.com/v4/spreadsheets/{$spreadsheet->google_spreadsheet_id}/values/{$range}"
                )->throw();

                $rows = $valRes->json('values', []);
                $ws = $spreadsheet->worksheets()->firstOrCreate(
                    ['title' => $tabTitle],
                    ['columns_schema' => [], 'sort_order' => 1]
                );

                foreach (array_slice($rows, 1) as $idx => $rawRow) {
                    $extIdx = $idx + 2;
                    $cells = [];
                    foreach ($rawRow as $colIdx => $val) {
                        $cells['col_' . chr(65 + $colIdx)] = $val;
                    }
                    $hash = substr(sha1(json_encode($cells)), 0, 16);
                    $map = SmRowMapping::where('worksheet_id', $ws->id)
                        ->where('external_row_index', $extIdx)
                        ->first();

                    if (!$map) {
                        $row = SmWorksheetRow::create([
                            'worksheet_id' => $ws->id,
                            'row_number' => $ws->rows()->count() + 1,
                            'external_row_index' => $extIdx,
                            'cells' => $cells,
                            'source' => 'Google Sheets',
                            'sync_status' => 'Synced',
                            'updated_by' => $actor,
                        ]);
                        SmRowMapping::create([
                            'spreadsheet_id' => $spreadsheet->id,
                            'worksheet_id' => $ws->id,
                            'external_row_index' => $extIdx,
                            'dashboard_row_id' => $row->id,
                            'row_hash' => $hash,
                            'last_synced_at' => now(),
                        ]);
                        $created++;
                    } elseif ($map->row_hash !== $hash && $direction === 'Two-Way') {
                        $local = SmWorksheetRow::find($map->dashboard_row_id);
                        if ($local && $local->sync_status === 'Pending Push') {
                            SmConflict::create([
                                'spreadsheet_id' => $spreadsheet->id,
                                'worksheet_id' => $ws->id,
                                'row_id' => $local->id,
                                'row_number' => $local->row_number,
                                'sheet_version' => $cells,
                                'dashboard_version' => $local->cells,
                                'conflicting_fields' => array_keys($cells),
                                'status' => 'Open',
                            ]);
                            $local->update(['sync_status' => 'Conflict']);
                            $conflicts++;
                        } elseif ($local) {
                            $local->update(['cells' => $cells, 'sync_status' => 'Synced']);
                            $map->update(['row_hash' => $hash, 'last_synced_at' => now()]);
                            $updated++;
                        }
                    }
                }
            }

            $spreadsheet->update([
                'last_synced_at' => now(),
                'sync_status' => $conflicts > 0 ? 'Conflict' : 'Successful',
            ]);
        });

        return SmSyncHistory::create([
            'spreadsheet_id' => $spreadsheet->id,
            'direction' => $direction,
            'trigger_source' => $trigger,
            'started_at' => $startedAt,
            'completed_at' => now(),
            'created_count' => $created,
            'updated_count' => $updated,
            'conflict_count' => $conflicts,
            'status' => $conflicts > 0 ? 'Conflict' : 'Successful',
            'actor' => $actor,
        ]);
    }
}
