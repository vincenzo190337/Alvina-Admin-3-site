<?php

use App\Services\BackupRestoreService;
use App\Services\SecurityPolicyService;
use Illuminate\Support\Facades\Schedule;

// Automated Daily Encrypted Backup at 02:00 Asia/Dhaka
Schedule::call(function (BackupRestoreService $backups): void {
    $backups->createEncryptedBackup(
        'Scheduled Daily Auto Backup',
        'Scheduled',
        ['all'],
        'daily',
        'private_server',
        'System Scheduler',
        'System',
        '127.0.0.1'
    );
    $backups->enforceRetentionPolicy('System Scheduler', 'System', '127.0.0.1');
})->dailyAt('02:00')
    ->timezone('Asia/Dhaka')
    ->name('erp-daily-encrypted-backup')
    ->withoutOverlapping();

// Automated Weekly Encrypted Backup Sunday at 03:00 Asia/Dhaka
Schedule::call(function (BackupRestoreService $backups): void {
    $backups->createEncryptedBackup(
        'Scheduled Weekly Auto Backup',
        'Scheduled',
        ['all'],
        'weekly',
        'private_server',
        'System Scheduler',
        'System',
        '127.0.0.1'
    );
})->weeklyOn(0, '03:00')
    ->timezone('Asia/Dhaka')
    ->name('erp-weekly-encrypted-backup')
    ->withoutOverlapping();

// Automated Monthly Encrypted Backup 1st at 04:00 Asia/Dhaka
Schedule::call(function (BackupRestoreService $backups): void {
    $backups->createEncryptedBackup(
        'Scheduled Monthly Auto Backup',
        'Scheduled',
        ['all'],
        'monthly',
        'private_server',
        'System Scheduler',
        'System',
        '127.0.0.1'
    );
})->monthlyOn(1, '04:00')
    ->timezone('Asia/Dhaka')
    ->name('erp-monthly-encrypted-backup')
    ->withoutOverlapping();

// Hourly Storage Quota Threshold Monitor (80% warning, 90% critical, 95% auto-cleanup)
Schedule::call(function (BackupRestoreService $backups, SecurityPolicyService $security): void {
    $usage = $backups->storageUsage();
    if ($usage['thresholdLevel'] === 'cleanup_95' || $usage['thresholdLevel'] === 'blocked_100') {
        $backups->enforceRetentionPolicy('Quota Guard', 'System', '127.0.0.1');
        $security->logEvent('Backup Quota Auto-Cleanup', 'System', "Threshold {$usage['thresholdLevel']} triggered", '127.0.0.1');
    } elseif (in_array($usage['thresholdLevel'], ['warning_80', 'critical_90'], true)) {
        $security->logEvent('Backup Storage Quota Alert', 'System', "Storage at {$usage['percentUsed']}%", '127.0.0.1');
    }
})->hourly()
    ->name('erp-hourly-quota-monitor')
    ->withoutOverlapping();
