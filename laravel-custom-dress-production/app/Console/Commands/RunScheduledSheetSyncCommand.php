<?php

namespace App\Console\Commands;

use App\Jobs\SyncConnectedSpreadsheetJob;
use App\Models\SheetManagement\SmSpreadsheet;
use Illuminate\Console\Command;

class RunScheduledSheetSyncCommand extends Command
{
    protected $signature = 'alvina:sheets-sync';
    protected $description = 'Dispatch background live sync jobs for all enabled ALVINA Google Spreadsheets';

    public function handle(): int
    {
        $sheets = SmSpreadsheet::where('sync_enabled', true)
            ->whereNotNull('google_account_id')
            ->get();

        foreach ($sheets as $sheet) {
            SyncConnectedSpreadsheetJob::dispatch($sheet->id, 'Two-Way', 'Artisan Scheduler');
        }

        $this->info("Dispatched {$sheets->count()} spreadsheet sync jobs.");
        return self::SUCCESS;
    }
}
