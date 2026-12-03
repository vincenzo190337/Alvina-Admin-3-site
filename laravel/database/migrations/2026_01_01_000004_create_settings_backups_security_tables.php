<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('system_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('section', 60)->index(); // general | website | orders | delivery | payments | business | notifications | backup | security | system
            $table->string('key', 120)->unique();
            $table->json('value')->nullable();
            $table->json('previous_snapshot')->nullable();
            $table->string('updated_by')->nullable();
            $table->timestamps();
        });

        Schema::create('backup_records', function (Blueprint $table): void {
            $table->id();
            $table->string('backup_id', 60)->unique();
            $table->string('name');
            $table->string('type', 40); // Full System | Database Only | Module Export | Pre-Restore Safety | Scheduled
            $table->string('format', 40); // AES-256-GCM Bundle | CSV | Excel | JSON
            $table->json('scope_modules')->nullable();
            $table->string('created_by');
            $table->string('actor_role', 60);
            $table->unsignedInteger('duration_ms')->default(0);
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->string('size_label', 40);
            $table->string('storage_target', 40)->default('private_server');
            $table->string('storage_path')->nullable();
            $table->string('encryption_status', 60);
            $table->string('checksum_sha256', 128);
            $table->string('verification_status', 40)->default('Verified');
            $table->string('backup_status', 40)->default('Verified');
            $table->string('retention_category', 30)->default('manual');
            $table->boolean('pinned')->default(false);
            $table->json('record_counts')->nullable();
            $table->timestamp('deleted_file_at')->nullable();
            $table->timestamps();
        });

        Schema::create('backup_audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('log_id', 60)->unique();
            $table->string('user_id', 60);
            $table->string('user_name');
            $table->string('role', 60);
            $table->string('action', 120);
            $table->string('ip_address', 64)->nullable();
            $table->text('reason')->nullable();
            $table->string('affected_records')->nullable();
            $table->string('backup_id', 60)->nullable();
            $table->string('operation_status', 30)->default('Success');
            $table->timestamp('logged_at');
            $table->timestamps();
        });

        Schema::create('storage_target_configs', function (Blueprint $table): void {
            $table->id();
            $table->string('target_type', 40)->unique();
            $table->string('label');
            $table->string('endpoint_or_bucket')->nullable();
            $table->string('region', 60)->nullable();
            $table->string('masked_access_key', 60)->nullable();
            $table->text('encrypted_credentials')->nullable();
            $table->boolean('enabled')->default(false);
            $table->string('last_test_status', 30)->nullable();
            $table->timestamp('last_tested_at')->nullable();
            $table->timestamps();
        });

        Schema::create('security_sessions', function (Blueprint $table): void {
            $table->id();
            $table->string('session_id', 80)->unique();
            $table->string('user_id', 60)->index();
            $table->string('user_name');
            $table->string('role', 60);
            $table->string('device', 80)->nullable();
            $table->string('browser', 80)->nullable();
            $table->string('ip_address', 64)->nullable();
            $table->string('status', 30)->default('Active'); // Active | Revoked | Expired
            $table->boolean('trusted')->default(false);
            $table->timestamp('login_at');
            $table->timestamp('last_activity_at');
            $table->timestamps();
        });

        Schema::create('security_event_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('event_id', 60)->unique();
            $table->string('action', 120);
            $table->string('actor');
            $table->text('detail')->nullable();
            $table->string('ip_address', 64)->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('two_factor_secrets', function (Blueprint $table): void {
            $table->id();
            $table->string('user_id', 60)->unique();
            $table->text('encrypted_secret')->nullable();
            $table->json('hashed_recovery_codes')->nullable();
            $table->boolean('enabled')->default(false);
            $table->timestamp('enabled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('two_factor_secrets');
        Schema::dropIfExists('security_event_logs');
        Schema::dropIfExists('security_sessions');
        Schema::dropIfExists('storage_target_configs');
        Schema::dropIfExists('backup_audit_logs');
        Schema::dropIfExists('backup_records');
        Schema::dropIfExists('system_settings');
    }
};
