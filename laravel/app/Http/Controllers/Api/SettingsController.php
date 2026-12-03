<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateSettingsRequest;
use App\Models\BackupAuditLog;
use App\Models\BackupRecord;
use App\Models\SecurityEventLog;
use App\Models\SecuritySession;
use App\Models\StorageTargetConfig;
use App\Models\SystemSetting;
use App\Services\BackupRestoreService;
use App\Services\IntegrationGatewayService;
use App\Services\SecurityPolicyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function __construct(
        private readonly BackupRestoreService $backupService,
        private readonly IntegrationGatewayService $integrations,
        private readonly SecurityPolicyService $security
    ) {
    }

    public function state(Request $request): JsonResponse
    {
        $user = $request->user();
        $twoFa = \DB::table('two_factor_secrets')->where('user_id', (string) ($user?->id ?? 'admin'))->first();

        return response()->json([
            'backupRecords' => BackupRecord::orderByDesc('created_at')->limit(50)->get(),
            'backupAuditLogs' => BackupAuditLog::orderByDesc('logged_at')->limit(80)->get(),
            'storageTargets' => StorageTargetConfig::all(),
            'storageUsage' => $this->backupService->storageUsage(),
            'securitySessions' => SecuritySession::orderByDesc('last_activity_at')->limit(40)->get(),
            'securityEventLogs' => SecurityEventLog::orderByDesc('occurred_at')->limit(60)->get(),
            'twoFactorStatus' => [
                'enabled' => (bool) ($twoFa?->enabled ?? false),
                'configured' => (bool) ($twoFa && $twoFa->encrypted_secret),
                'remainingRecoveryCodes' => $twoFa ? count(json_decode((string) $twoFa->hashed_recovery_codes, true) ?: []) : 0,
                'enabledAt' => $twoFa?->enabled_at,
            ],
            'connectedProviders' => $this->integrations->getConnectedMessagingStatus(),
            'hasPreviousConfig' => SystemSetting::whereNotNull('previous_snapshot')->exists(),
        ]);
    }

    public function saveSection(UpdateSettingsRequest $request): JsonResponse
    {
        $data = $request->validated();
        $userName = $request->user()?->name ?? 'Admin';

        $setting = SystemSetting::firstOrNew(['key' => $data['section'] . '_settings']);
        $previous = $setting->value;
        $setting->section = $data['section'];
        $setting->previous_snapshot = $previous;
        $setting->value = array_merge(is_array($previous) ? $previous : [], $data['configPatch']);
        $setting->updated_by = $userName;
        $setting->save();

        $this->security->logEvent(
            'Settings Updated',
            $userName,
            $data['summary'] ?? "Updated {$data['section']} configuration",
            (string) $request->ip()
        );

        return response()->json([
            'ok' => true,
            'section' => $data['section'],
            'config' => $setting->value,
        ]);
    }

    public function restorePrevious(Request $request): JsonResponse
    {
        $last = SystemSetting::whereNotNull('previous_snapshot')->orderByDesc('updated_at')->first();
        if (! $last) {
            return response()->json(['error' => 'No previous configuration snapshot available.'], 404);
        }

        $current = $last->value;
        $last->update([
            'value' => $last->previous_snapshot,
            'previous_snapshot' => $current,
            'updated_by' => $request->user()?->name ?? 'Admin',
        ]);

        return response()->json(['ok' => true, 'config' => $last->value]);
    }

    public function sendTestNotification(Request $request): JsonResponse
    {
        $channel = (string) $request->input('channel', 'In-App');
        $eventLabel = (string) $request->input('eventLabel', 'Test Alert');

        $this->security->logEvent(
            'Test Notification Triggered',
            $request->user()?->name ?? 'Admin',
            "{$channel} -> {$eventLabel}",
            (string) $request->ip()
        );

        return response()->json([
            'ok' => true,
            'detail' => "Verified {$channel} dispatch simulation for \"{$eventLabel}\".",
        ]);
    }
}
