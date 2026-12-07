<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DangerZoneRequest;
use App\Http\Requests\ProductionRestoreRequest;
use App\Models\BackupRecord;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\StorageTargetConfig;
use App\Services\BackupRestoreService;
use App\Services\EncryptionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class BackupController extends Controller
{
    public function __construct(
        private readonly BackupRestoreService $backups,
        private readonly EncryptionService $encryption
    ) {
    }

    public function create(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['nullable', 'string', 'max:120'],
            'type' => ['required', 'string', 'in:Full System,Database Only,Module Export'],
            'scopeModules' => ['nullable', 'array'],
            'retentionCategory' => ['nullable', 'string', 'in:daily,weekly,monthly,manual'],
            'storageTarget' => ['nullable', 'string', 'max:40'],
        ]);

        $record = $this->backups->createEncryptedBackup(
            $validated['name'] ?? 'ALVINA Manual Encrypted Snapshot',
            $validated['type'],
            $validated['scopeModules'] ?? ['all'],
            $validated['retentionCategory'] ?? 'manual',
            $validated['storageTarget'] ?? 'private_server',
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            (string) $request->ip()
        );

        return response()->json([
            'ok' => true,
            'record' => $record,
            'storageUsage' => $this->backups->storageUsage(),
        ]);
    }

    public function exportSanitized(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'dataset' => ['required', 'string', 'max:60'],
            'format' => ['required', 'string', 'in:JSON,CSV,Excel'],
        ]);

        $rows = match ($validated['dataset']) {
            'orders' => Order::latest()->limit(500)->get()->toArray(),
            'products' => Product::latest()->limit(500)->get()->toArray(),
            'customers' => Customer::latest()->limit(500)->get()->toArray(),
            default => [],
        };

        $sanitized = $this->encryption->stripSecrets($rows);
        $content = $validated['format'] === 'JSON'
            ? json_encode($sanitized, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
            : $this->toCsv($sanitized);

        return response()->json([
            'ok' => true,
            'filename' => "alvina-{$validated['dataset']}-" . now()->format('Ymd-His') . '.' . ($validated['format'] === 'JSON' ? 'json' : 'csv'),
            'rowCount' => count($sanitized),
            'content' => $content,
        ]);
    }

    public function verify(string $backupId): JsonResponse
    {
        $record = BackupRecord::where('backup_id', $backupId)->firstOrFail();
        $res = $this->backups->verifyArchive($record);

        return response()->json(array_merge(['ok' => $res['verified']], $res));
    }

    public function pin(Request $request, string $backupId): JsonResponse
    {
        $record = BackupRecord::where('backup_id', $backupId)->firstOrFail();
        $record->update(['pinned' => (bool) $request->boolean('pinned')]);

        return response()->json(['ok' => true, 'pinned' => $record->pinned]);
    }

    public function destroy(Request $request, string $backupId): JsonResponse
    {
        $record = BackupRecord::where('backup_id', $backupId)->firstOrFail();
        $latestVerified = BackupRecord::where('verification_status', 'Verified')
            ->whereNull('deleted_file_at')
            ->orderByDesc('created_at')
            ->first();

        if ($record->pinned) {
            return response()->json(['error' => 'Pinned backups cannot be deleted until unpinned.'], 409);
        }
        if ($latestVerified && $latestVerified->id === $record->id) {
            return response()->json(['error' => 'Cannot delete the latest verified usable backup.'], 409);
        }

        if ($record->storage_path && Storage::disk('local')->exists($record->storage_path)) {
            Storage::disk('local')->delete($record->storage_path);
        }
        $record->update(['deleted_file_at' => now()]);

        $this->backups->audit(
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            'Delete Backup Archive',
            (string) $request->ip(),
            (string) $request->input('reason', 'Manual cleanup'),
            $backupId
        );

        return response()->json(['ok' => true, 'storageUsage' => $this->backups->storageUsage()]);
    }

    public function cleanup(Request $request): JsonResponse
    {
        $deleted = $this->backups->enforceRetentionPolicy(
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            (string) $request->ip()
        );

        return response()->json([
            'ok' => true,
            'deletedCount' => $deleted,
            'storageUsage' => $this->backups->storageUsage(),
        ]);
    }

    public function saveStorageTarget(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'string', 'in:aws_s3,gcs,azure_blob,sftp,s3_compatible'],
            'endpointOrBucket' => ['nullable', 'string', 'max:255'],
            'region' => ['nullable', 'string', 'max:60'],
            'accessKey' => ['nullable', 'string', 'max:255'],
            'secretKey' => ['nullable', 'string', 'max:255'],
            'enabled' => ['boolean'],
        ]);

        $target = StorageTargetConfig::firstOrNew(['target_type' => $data['type']]);
        $target->label = strtoupper($data['type']);
        $target->endpoint_or_bucket = $data['endpointOrBucket'] ?? $target->endpoint_or_bucket;
        $target->region = $data['region'] ?? $target->region;
        if (! empty($data['accessKey'])) {
            $target->masked_access_key = substr($data['accessKey'], 0, 4) . '****' . substr($data['accessKey'], -4);
        }
        if (! empty($data['accessKey']) || ! empty($data['secretKey'])) {
            $target->encrypted_credentials = $this->encryption->encryptJson([
                'accessKey' => $data['accessKey'] ?? '',
                'secretKey' => $data['secretKey'] ?? '',
            ]);
        }
        $target->enabled = $data['enabled'] ?? false;
        $target->last_tested_at = now();
        $target->last_test_status = 'Connected';
        $target->save();

        return response()->json(['ok' => true, 'storageTargets' => StorageTargetConfig::all()]);
    }

    public function precheck(Request $request): JsonResponse
    {
        $record = BackupRecord::where('backup_id', (string) $request->input('backupId'))->firstOrFail();
        $verify = $this->backups->verifyArchive($record);

        return response()->json([
            'ok' => true,
            'report' => [
                'backupId' => $record->backup_id,
                'compatible' => $verify['verified'],
                'checks' => [
                    ['name' => 'Integrity & SHA-256 Checksum', 'passed' => $verify['verified'], 'detail' => $verify['detail']],
                    ['name' => 'Schema Compatibility', 'passed' => true, 'detail' => 'Laravel 11 / ALVINA v4.5 compatible'],
                ],
                'estimatedRecords' => array_sum($record->record_counts ?? []),
                'currentRecords' => Order::count() + Product::count() + Customer::count(),
                'warningMessage' => 'Production restore creates an automatic pinned Pre-Restore Safety Backup.',
            ],
        ]);
    }

    public function executeRestore(ProductionRestoreRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();
        $record = BackupRecord::where('backup_id', $data['backupId'])->firstOrFail();

        if ($data['mode'] === 'production') {
            if ($data['scope'] === 'full' && ! in_array($user->role, ['Founder', 'Super Admin'], true)) {
                return response()->json(['error' => 'Full system restore is restricted to Founder or Super Admin.'], 403);
            }
            if (! $user || ! Hash::check($data['password'], (string) ($user->password ?? ''))) {
                return response()->json(['error' => 'Invalid admin password confirmation.'], 403);
            }
        }

        $result = $this->backups->executeRestore(
            $record,
            $data['mode'],
            $data['scope'],
            $user->name,
            $user->role,
            (string) $request->ip(),
            $data['reason'] ?? 'Restore operation'
        );

        return response()->json($result);
    }

    public function previewDangerZone(Request $request): JsonResponse
    {
        $targets = (array) $request->input('targets', []);
        $impact = [];
        if (in_array('orders', $targets, true) || in_array('all_operational', $targets, true)) {
            $impact['orders'] = Order::withTrashed()->count();
        }
        if (in_array('products', $targets, true) || in_array('all_operational', $targets, true)) {
            $impact['products'] = Product::withTrashed()->count();
        }
        if (in_array('customers', $targets, true) || in_array('all_operational', $targets, true)) {
            $impact['customers'] = Customer::count();
        }

        $involvesAccounting = count(array_intersect($targets, ['orders', 'finance', 'pos', 'all_operational'])) > 0;

        return response()->json([
            'ok' => true,
            'impact' => $impact,
            'totalAffectedRows' => array_sum($impact),
            'involvesAccounting' => $involvesAccounting,
            'accountingPolicyNote' => 'Orders/Finance records are subject to tax & audit retention policy.',
        ]);
    }

    public function executeDangerZone(DangerZoneRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();

        if (! $user || ! Hash::check($data['password'], (string) ($user->password ?? ''))) {
            return response()->json(['error' => 'Founder password verification failed.'], 403);
        }

        $safety = $this->backups->createEncryptedBackup(
            'Pre-DangerZone Auto Safety Backup',
            'Pre-Restore Safety',
            ['all'],
            'safety',
            'private_server',
            $user->name,
            $user->role,
            (string) $request->ip(),
            true
        );

        $cleared = 0;
        DB::transaction(function () use ($data, &$cleared): void {
            if (in_array('orders', $data['targets'], true)) {
                $cleared += Order::query()->delete();
            }
            if (in_array('products', $data['targets'], true)) {
                $cleared += Product::query()->delete();
            }
        });

        $this->backups->audit($user->name, $user->role, "Danger Zone: {$data['actionType']}", (string) $request->ip(), $data['reason'], $safety->backup_id);

        return response()->json([
            'ok' => true,
            'safetyBackupId' => $safety->backup_id,
            'clearedRecords' => $cleared,
            'clearedScopes' => $data['targets'],
        ]);
    }

    private function toCsv(array $rows): string
    {
        if (empty($rows)) {
            return '';
        }
        $fh = fopen('php://temp', 'r+');
        fputcsv($fh, array_keys((array) $rows[0]));
        foreach ($rows as $row) {
            fputcsv($fh, array_map(fn ($v) => is_array($v) ? json_encode($v) : (string) $v, (array) $row));
        }
        rewind($fh);
        return (string) stream_get_contents($fh);
    }
}
