<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ApiKeyRecord;
use App\Models\BackupAuditLog;
use App\Models\BackupRecord;
use App\Models\IntegrationProvider;
use App\Models\SecurityEventLog;
use App\Models\SecuritySession;
use App\Models\Store;
use App\Models\SystemSetting;
use App\Models\WebhookDelivery;
use App\Services\AuditLogService;
use App\Services\BackupRestoreService;
use App\Services\FeatureFlagService;
use App\Services\IntegrationGatewayService;
use App\Services\NotificationService;
use App\Services\SecurityPolicyService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AdminSettingsController extends Controller
{
    public function __construct(
        private readonly FeatureFlagService $features,
        private readonly BackupRestoreService $backups,
        private readonly IntegrationGatewayService $integrations,
        private readonly NotificationService $notifications,
        private readonly SecurityPolicyService $securityPolicy,
        private readonly AuditLogService $audit
    ) {
    }

    private function renderSettingsTab(string $tab)
    {
        return view('admin.settings.index', [
            'tab' => $tab,
            'features' => $this->features->all(),
            'settings' => SystemSetting::all()->pluck('value', 'key')->toArray(),
            'providers' => IntegrationProvider::all()->keyBy('provider_key'),
            'apiKeys' => ApiKeyRecord::latest()->get(),
            'webhooks' => WebhookDelivery::latest()->take(25)->get(),
            'backups' => BackupRecord::latest()->take(20)->get(),
            'backupLogs' => BackupAuditLog::latest('logged_at')->take(25)->get(),
            'securitySessions' => SecuritySession::latest('last_activity_at')->take(25)->get(),
            'securityEvents' => SecurityEventLog::latest('occurred_at')->take(25)->get(),
            'stores' => Store::orderBy('name')->get(),
            'storageUsage' => $this->backups->storageUsage(),
        ]);
    }

    public function index(Request $request)
    {
        return $this->renderSettingsTab((string) $request->query('tab', 'general'));
    }

    public function general()
    {
        return $this->renderSettingsTab('general');
    }

    public function website()
    {
        return $this->renderSettingsTab('website');
    }

    public function order()
    {
        return $this->renderSettingsTab('order');
    }

    public function delivery()
    {
        return $this->renderSettingsTab('delivery');
    }

    public function paymentTax()
    {
        return $this->renderSettingsTab('payment_tax');
    }

    public function businessInvoice()
    {
        return $this->renderSettingsTab('business_invoice');
    }

    public function notifications()
    {
        return $this->renderSettingsTab('notifications');
    }

    public function backupRecovery()
    {
        return $this->renderSettingsTab('backup_recovery');
    }

    public function security()
    {
        return $this->renderSettingsTab('security');
    }

    public function systemMaintenance()
    {
        return $this->renderSettingsTab('system_maintenance');
    }

    public function saveTab(Request $request, string $section)
    {
        $payload = $request->except(['_token', '_method']);
        $setting = SystemSetting::firstOrNew(['key' => $section . '_settings']);
        $setting->section = $section;
        $setting->previous_snapshot = $setting->value;
        $setting->value = array_merge(is_array($setting->value) ? $setting->value : [], $payload);
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        $this->audit->record('settings', "Updated {$section} settings", SystemSetting::class, $setting->id, [], $request);

        return back()->with('success', ucfirst(str_replace('_', ' ', $section)) . ' settings saved.');
    }

    public function restorePrevious(Request $request)
    {
        $data = $request->validate(['section' => ['required', 'string', 'max:60']]);
        $setting = SystemSetting::where('key', $data['section'] . '_settings')->first();
        if (! $setting || ! $setting->previous_snapshot) {
            return back()->withErrors(['settings' => 'No previous snapshot available for this section.']);
        }

        $setting->update([
            'value' => $setting->previous_snapshot,
            'updated_by' => $request->user()?->name ?? 'Admin',
        ]);

        return back()->with('success', 'Restored previous settings snapshot.');
    }

    public function saveModules(Request $request)
    {
        $patch = [];
        foreach (array_keys(FeatureFlagService::OPTIONAL_MODULES) as $moduleKey) {
            $patch[$moduleKey] = $request->boolean($moduleKey);
        }

        $this->features->setModules($patch, $request->user()?->name ?? 'Admin');
        $this->audit->record('settings', 'Updated optional modules', null, null, $patch, $request);

        return back()->with('success', 'Optional module toggles saved.');
    }

    public function saveIntegration(Request $request)
    {
        $data = $request->validate([
            'provider_key' => ['required', 'string', 'max:60'],
            'category' => ['required', 'string', 'max:40'],
            'display_name' => ['required', 'string', 'max:120'],
            'mode' => ['nullable', 'in:Sandbox,Live'],
            'enabled' => ['nullable', 'boolean'],
            'credentials' => ['nullable', 'array'],
        ]);

        $creds = array_filter($data['credentials'] ?? [], fn ($v) => $v !== null && $v !== '');
        $enabled = $request->boolean('enabled') && ! empty($creds);

        $this->integrations->upsertProvider(
            $data['provider_key'],
            $data['category'],
            $data['display_name'],
            $enabled,
            $data['mode'] ?? 'Live',
            $creds
        );

        $this->audit->record('integrations', "Saved provider {$data['provider_key']}", null, null, [], $request);

        return back()->with('success', "{$data['display_name']} integration saved.");
    }

    public function sendTestNotification(Request $request)
    {
        $data = $request->validate([
            'channel' => ['required', 'in:sms,whatsapp,email'],
            'target' => ['required', 'string', 'max:180'],
        ]);

        $msg = "ALVINA Settings test notification at " . now()->toDateTimeString();
        if ($data['channel'] === 'sms') {
            $rec = $this->notifications->dispatchSms($data['target'], $msg, 'test');
        } elseif ($data['channel'] === 'whatsapp') {
            $rec = $this->notifications->dispatchWhatsApp($data['target'], $msg, 'test');
        } else {
            $rec = $this->notifications->dispatchEmail($data['target'], 'ALVINA Test Notification', $msg, 'test');
        }

        return back()->with('success', "Test {$data['channel']} notification status: {$rec->status}");
    }

    public function createBackup(Request $request)
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:140'],
            'type' => ['nullable', 'in:Manual,Scheduled'],
        ]);

        $record = $this->backups->createEncryptedBackup(
            $data['name'] ?? 'Manual Backup ' . now()->format('Y-m-d H:i'),
            $data['type'] ?? 'Manual',
            ['all'],
            'manual',
            'private_server',
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            (string) $request->ip(),
            false
        );

        return back()->with('success', "Encrypted backup {$record->backup_id} created.");
    }

    public function exportSanitizedBackup(Request $request)
    {
        $record = $this->backups->createEncryptedBackup(
            'Sanitized Export ' . now()->format('Y-m-d H:i'),
            'Sanitized',
            ['orders', 'products', 'customers'],
            'manual',
            'private_server',
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            (string) $request->ip(),
            false
        );

        return back()->with('success', "Sanitized backup {$record->backup_id} generated.");
    }

    public function verifyBackup(string $backupId)
    {
        $record = BackupRecord::where('backup_id', $backupId)->firstOrFail();
        $result = $this->backups->verifyArchive($record);

        return $result['verified']
            ? back()->with('success', $result['detail'])
            : back()->withErrors(['backup' => $result['detail']]);
    }

    public function pinBackup(string $backupId)
    {
        $record = BackupRecord::where('backup_id', $backupId)->firstOrFail();
        $record->update(['pinned' => ! $record->pinned]);

        return back()->with('success', $record->pinned ? 'Backup pinned.' : 'Backup unpinned.');
    }

    public function deleteBackup(string $backupId)
    {
        $record = BackupRecord::where('backup_id', $backupId)->firstOrFail();
        if ($record->pinned) {
            return back()->withErrors(['backup' => 'Unpin the backup before deleting.']);
        }
        if ($record->storage_path && \Illuminate\Support\Facades\Storage::disk('local')->exists($record->storage_path)) {
            \Illuminate\Support\Facades\Storage::disk('local')->delete($record->storage_path);
        }
        $record->update(['deleted_file_at' => now()]);

        return back()->with('success', 'Backup archive removed.');
    }

    public function restorePrecheck(Request $request)
    {
        $data = $request->validate(['backup_id' => ['required', 'string']]);
        $record = BackupRecord::where('backup_id', $data['backup_id'])->firstOrFail();
        $result = $this->backups->executeRestore(
            $record,
            'test',
            'full',
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            (string) $request->ip(),
            'Admin UI Precheck'
        );

        return back()->with('success', "Precheck passed: {$result['totalRecordsInSnapshot']} records ready across {$result['collectionsCount']} collections.");
    }

    public function executeRestore(Request $request)
    {
        $data = $request->validate([
            'backup_id' => ['required', 'string'],
            'confirmation' => ['required', 'in:RESTORE'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        $record = BackupRecord::where('backup_id', $data['backup_id'])->firstOrFail();
        $res = $this->backups->executeRestore(
            $record,
            'production',
            'full',
            $request->user()?->name ?? 'Admin',
            $request->user()?->role ?? 'Admin',
            (string) $request->ip(),
            $data['reason'] ?? 'Verified restore from Settings UI'
        );

        return back()->with('success', "Restore completed. Auto safety backup: {$res['safetyBackupId']}");
    }

    public function executeDangerZone(Request $request)
    {
        $data = $request->validate([
            'action' => ['required', 'in:clear_cache,reset_demo_flags'],
            'confirmation' => ['required', 'in:CONFIRM'],
        ]);

        if ($data['action'] === 'clear_cache') {
            Artisan::call('optimize:clear');
        }

        $this->audit->record('settings', "Founder Danger Zone: {$data['action']}", null, null, [], $request);

        return back()->with('success', 'Founder action executed.');
    }

    public function updateCredentials(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            return back()->withErrors(['current_password' => 'Current password does not match.']);
        }

        $policy = SystemSetting::where('key', 'security_settings')->value('value') ?? [];
        $errors = $this->securityPolicy->validatePasswordComplexity($data['new_password'], is_array($policy) ? $policy : []);
        if (! empty($errors)) {
            return back()->withErrors(['new_password' => implode(' ', $errors)]);
        }

        $user->update(['password' => $data['new_password']]);
        $this->securityPolicy->logEvent('Admin Password Changed', $user->email, 'Password rotated in Settings', (string) $request->ip());

        return back()->with('success', 'Administrator password updated.');
    }

    public function manage2fa(Request $request)
    {
        $user = $request->user();
        $enable = $request->boolean('enable');
        $recovery = $this->securityPolicy->generateRecoveryCodes(8);

        $encryptedSecret = null;
        $plainSecret = null;
        if ($enable && class_exists(\PragmaRX\Google2FA\Google2FA::class)) {
            $google2fa = new \PragmaRX\Google2FA\Google2FA();
            $plainSecret = $google2fa->generateSecretKey();
            $encryptedSecret = \Illuminate\Support\Facades\Crypt::encryptString($plainSecret);
        }

        DB::table('two_factor_secrets')->updateOrInsert(
            ['user_id' => (string) $user->id],
            [
                'enabled' => $enable,
                'encrypted_secret' => $enable ? $encryptedSecret : null,
                'hashed_recovery_codes' => json_encode($recovery['hashed']),
                'enabled_at' => $enable ? now() : null,
                'updated_at' => now(),
            ]
        );
        $user->update(['two_factor_enabled' => $enable]);
        $this->securityPolicy->logEvent($enable ? '2FA Enabled' : '2FA Disabled', $user->email, 'Updated in Settings', (string) $request->ip());

        if (! $enable) {
            return back()->with('success', '2FA disabled.');
        }

        $msg = '2FA enabled.';
        if ($plainSecret) {
            $msg .= " Authenticator Secret Key: {$plainSecret} |";
        }
        $msg .= ' One-time Recovery Codes: ' . implode(', ', $recovery['plain']);

        return back()->with('success', $msg);
    }

    public function manageSessions(Request $request)
    {
        $data = $request->validate([
            'session_id' => ['required', 'string'],
            'action' => ['required', 'in:revoke,trust'],
        ]);

        SecuritySession::where('session_id', $data['session_id'])->update(
            $data['action'] === 'revoke' ? ['status' => 'Revoked'] : ['trusted' => true]
        );

        return back()->with('success', 'Security session updated.');
    }

    public function maintenanceAction(Request $request)
    {
        $data = $request->validate([
            'action' => ['required', 'in:toggle_website,toggle_admin,clear_cache'],
        ]);

        if ($data['action'] === 'clear_cache') {
            Artisan::call('optimize:clear');

            return back()->with('success', 'Application caches cleared.');
        }

        $setting = SystemSetting::firstOrNew(['key' => 'maintenance_settings']);
        $setting->section = 'system';
        $val = is_array($setting->value) ? $setting->value : [];
        if ($data['action'] === 'toggle_website') {
            $val['website_maintenance'] = ! ((bool) ($val['website_maintenance'] ?? false));
        } else {
            $val['admin_maintenance'] = ! ((bool) ($val['admin_maintenance'] ?? false));
        }
        $setting->value = $val;
        $setting->updated_by = $request->user()?->name ?? 'Admin';
        $setting->save();

        $this->audit->record('system', "Toggled {$data['action']}", SystemSetting::class, $setting->id, $val, $request);

        return back()->with('success', 'Maintenance mode state updated.');
    }
}
