<?php

namespace App\Jobs;

use App\Models\SheetManagement\SmSpreadsheet;
use App\Services\SheetManagement\GoogleSheetsSyncService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SyncConnectedSpreadsheetJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(
        public int $spreadsheetId,
        public string $direction = 'Two-Way',
        public string $actor = 'Scheduler'
    ) {}

    public function handle(GoogleSheetsSyncService $syncService): void
    {
        $sheet = SmSpreadsheet::find($this->spreadsheetId);
        if (!$sheet || !$sheet->sync_enabled) {
            return;
        }
        $syncService->syncSpreadsheet($sheet, $this->direction, $this->actor, 'Scheduled');
    }
}
