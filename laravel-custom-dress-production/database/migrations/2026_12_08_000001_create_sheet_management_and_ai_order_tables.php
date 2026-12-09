<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('sm_google_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('email')->unique();
            $table->string('display_name');
            $table->string('avatar_url')->nullable();
            $table->text('encrypted_access_token')->nullable();
            $table->text('encrypted_refresh_token')->nullable();
            $table->timestamp('token_expires_at')->nullable();
            $table->json('scopes')->nullable();
            $table->enum('status', ['Connected', 'Token Expired', 'Disconnected'])->default('Connected');
            $table->foreignId('connected_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('last_used_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('sm_spreadsheets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('google_account_id')->nullable()->constrained('sm_google_accounts')->nullOnDelete();
            $table->string('google_spreadsheet_id')->index();
            $table->string('spreadsheet_url')->nullable();
            $table->string('title');
            $table->boolean('is_default_workspace')->default(false);
            $table->boolean('sync_enabled')->default(true);
            $table->enum('sync_mode', ['two_way', 'sheet_to_dashboard', 'dashboard_to_sheet'])->default('two_way');
            $table->enum('sync_status', [
                'Connected',
                'Syncing',
                'Successful',
                'Failed',
                'Conflict',
                'Authorization Expired',
                'Disabled',
            ])->default('Connected');
            $table->timestamp('last_synced_at')->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('sm_worksheets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spreadsheet_id')->constrained('sm_spreadsheets')->cascadeOnDelete();
            $table->unsignedBigInteger('google_sheet_tab_id')->nullable();
            $table->string('title');
            $table->string('dress_code')->nullable()->index();
            $table->boolean('is_dress_code_tab')->default(false);
            $table->unsignedInteger('sort_order')->default(1);
            $table->json('columns_schema');
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();
            $table->unique(['spreadsheet_id', 'title']);
        });

        Schema::create('sm_worksheet_rows', function (Blueprint $table) {
            $table->id();
            $table->foreignId('worksheet_id')->constrained('sm_worksheets')->cascadeOnDelete();
            $table->unsignedInteger('row_number')->index();
            $table->unsignedInteger('external_row_index')->nullable()->index();
            $table->json('cells');
            $table->unsignedBigInteger('linked_order_id')->nullable()->index();
            $table->string('linked_order_code')->nullable();
            $table->enum('source', ['Dashboard', 'Google Sheets', 'Excel Import', 'AI Order'])->default('Dashboard');
            $table->enum('sync_status', ['Synced', 'Pending Push', 'Conflict', 'Local Only'])->default('Local Only');
            $table->string('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('sm_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spreadsheet_id')->constrained('sm_spreadsheets')->cascadeOnDelete();
            $table->foreignId('staff_user_id')->constrained('users')->cascadeOnDelete();
            $table->json('actions'); // ['view','add','edit','delete','import','export','manage_sync','manage_settings','manage_access']
            $table->boolean('active')->default(true);
            $table->string('granted_by')->nullable();
            $table->timestamp('granted_at')->nullable();
            $table->string('revoked_by')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->unique(['spreadsheet_id', 'staff_user_id']);
        });

        Schema::create('sm_row_mappings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spreadsheet_id')->constrained('sm_spreadsheets')->cascadeOnDelete();
            $table->foreignId('worksheet_id')->constrained('sm_worksheets')->cascadeOnDelete();
            $table->unsignedInteger('external_row_index');
            $table->foreignId('dashboard_row_id')->constrained('sm_worksheet_rows')->cascadeOnDelete();
            $table->string('row_hash', 64);
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamps();
            $table->unique(['worksheet_id', 'external_row_index']);
        });

        Schema::create('sm_conflicts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spreadsheet_id')->constrained('sm_spreadsheets')->cascadeOnDelete();
            $table->foreignId('worksheet_id')->constrained('sm_worksheets')->cascadeOnDelete();
            $table->foreignId('row_id')->constrained('sm_worksheet_rows')->cascadeOnDelete();
            $table->unsignedInteger('row_number');
            $table->json('sheet_version');
            $table->json('dashboard_version');
            $table->json('conflicting_fields');
            $table->enum('status', ['Open', 'Resolved', 'Ignored'])->default('Open');
            $table->enum('resolution', ['keep_sheet', 'keep_dashboard', 'merge'])->nullable();
            $table->string('resolved_by')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('sm_sync_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('spreadsheet_id')->constrained('sm_spreadsheets')->cascadeOnDelete();
            $table->string('direction');
            $table->string('trigger_source')->default('Manual');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedInteger('created_count')->default(0);
            $table->unsignedInteger('updated_count')->default(0);
            $table->unsignedInteger('deleted_count')->default(0);
            $table->unsignedInteger('conflict_count')->default(0);
            $table->unsignedInteger('error_count')->default(0);
            $table->string('status');
            $table->text('error_message')->nullable();
            $table->string('actor')->nullable();
            $table->timestamps();
        });

        Schema::create('sm_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('default_google_account_id')->nullable()->constrained('sm_google_accounts')->nullOnDelete();
            $table->string('default_sync_mode')->default('two_way');
            $table->unsignedInteger('sync_interval_minutes')->default(15);
            $table->boolean('auto_sync_enabled')->default(false);
            $table->string('conflict_policy')->default('flag_for_review');
            $table->boolean('duplicate_phone_detection')->default(true);
            $table->boolean('backup_before_overwrite')->default(true);
            $table->boolean('notify_on_sync_failure')->default(true);
            $table->string('import_image_handling')->default('preserve_url');
            $table->string('date_format')->default('YYYY-MM-DD');
            $table->string('currency_symbol')->default('৳');
            $table->timestamps();
        });

        Schema::create('ai_order_sessions', function (Blueprint $table) {
            $table->id();
            $table->string('idempotency_key')->unique();
            $table->longText('raw_input_text');
            $table->json('extraction_json');
            $table->json('customer_candidates_json')->nullable();
            $table->json('design_candidates_json')->nullable();
            $table->json('billing_json');
            $table->enum('status', ['Analyzed', 'Order Confirmed', 'Billed', 'Failed'])->default('Analyzed');
            $table->unsignedBigInteger('created_order_id')->nullable()->index();
            $table->unsignedBigInteger('created_invoice_id')->nullable()->index();
            $table->unsignedBigInteger('created_sheet_row_id')->nullable();
            $table->string('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('ai_order_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->nullable()->constrained('ai_order_sessions')->nullOnDelete();
            $table->string('action');
            $table->string('actor')->nullable();
            $table->text('details');
            $table->timestamps();
        });

        Schema::create('ai_order_settings', function (Blueprint $table) {
            $table->id();
            $table->string('preferred_provider')->default('gemini');
            $table->boolean('auto_create_customer')->default(true);
            $table->boolean('auto_generate_bill')->default(false);
            $table->string('default_delivery_zone')->default('dhaka');
            $table->string('default_size')->default('38');
            $table->boolean('sync_to_sheet_workspace')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_order_settings');
        Schema::dropIfExists('ai_order_audit_logs');
        Schema::dropIfExists('ai_order_sessions');
        Schema::dropIfExists('sm_settings');
        Schema::dropIfExists('sm_sync_histories');
        Schema::dropIfExists('sm_conflicts');
        Schema::dropIfExists('sm_row_mappings');
        Schema::dropIfExists('sm_permissions');
        Schema::dropIfExists('sm_worksheet_rows');
        Schema::dropIfExists('sm_worksheets');
        Schema::dropIfExists('sm_spreadsheets');
        Schema::dropIfExists('sm_google_accounts');
    }
};
