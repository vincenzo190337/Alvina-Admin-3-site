<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('media_records', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('original_name')->nullable();
            $table->string('filename')->unique();
            $table->string('folder', 80)->default('General');
            $table->string('mime_type', 60);
            $table->unsignedBigInteger('size_bytes')->default(0);
            $table->string('url');
            $table->string('uploaded_by')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_pages', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('page_category', 60)->default('General / Brand');
            $table->string('website_section', 40)->default('General'); // Dress | Skincare | Beauty Parlour | General
            $table->string('render_mode', 30)->default('builder'); // builder | imported_code
            $table->string('status', 30)->default('Draft')->index(); // Draft | Published | Scheduled | Archived
            $table->string('visibility', 20)->default('public');
            $table->string('draft_preview_token', 80)->nullable();
            $table->string('page_title')->nullable();
            $table->text('description')->nullable();
            $table->string('thumbnail')->nullable();
            $table->string('seo_title')->nullable();
            $table->text('seo_description')->nullable();
            $table->string('og_image')->nullable();
            $table->longText('seo_schema_json')->nullable();
            $table->boolean('lazy_load_images')->default(true);
            $table->json('blocks')->nullable();
            $table->json('whatsapp_cta')->nullable();
            $table->json('imported_code')->nullable();
            $table->json('campaign_link')->nullable();
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamp('expiry_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->string('created_by')->nullable();
            $table->string('updated_by')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('landing_page_versions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('landing_page_id')->constrained('landing_pages')->cascadeOnDelete();
            $table->unsignedInteger('version_number');
            $table->string('status', 30)->default('Draft');
            $table->string('note')->nullable();
            $table->json('blocks')->nullable();
            $table->json('imported_code')->nullable();
            $table->string('saved_by')->nullable();
            $table->timestamp('saved_at');
            $table->timestamps();
        });

        Schema::create('landing_redirects', function (Blueprint $table): void {
            $table->id();
            $table->string('from_slug')->unique();
            $table->string('to_slug');
            $table->foreignId('target_page_id')->nullable()->constrained('landing_pages')->nullOnDelete();
            $table->unsignedSmallInteger('status_code')->default(301);
            $table->boolean('is_active')->default(true);
            $table->unsignedBigInteger('hits')->default(0);
            $table->string('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_templates', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('category', 60); // Dress | Skincare | Beauty Parlour | Campaign | Offers | Product Collection
            $table->string('website_section', 40)->default('General');
            $table->text('description')->nullable();
            $table->string('thumbnail')->nullable();
            $table->boolean('is_default')->default(false);
            $table->json('blocks')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_forms', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('name');
            $table->string('form_type', 60)->default('Custom Form');
            $table->string('website_section', 40)->default('General');
            $table->json('linked_landing_page_ids')->nullable();
            $table->json('fields');
            $table->boolean('consent_enabled')->default(true);
            $table->string('consent_text')->nullable();
            $table->boolean('consent_required')->default(true);
            $table->string('success_message')->nullable();
            $table->string('redirect_url')->nullable();
            $table->json('spam_protection')->nullable();
            $table->string('status', 20)->default('Active');
            $table->unsignedBigInteger('submissions_count')->default(0);
            $table->string('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_leads', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('form_id', 64)->nullable()->index();
            $table->string('form_name');
            $table->foreignId('landing_page_id')->nullable()->constrained('landing_pages')->nullOnDelete();
            $table->string('source_page_title')->nullable();
            $table->string('source_slug')->nullable();
            $table->string('website_section', 40)->default('General');
            $table->string('name');
            $table->string('phone', 30)->index();
            $table->string('email')->nullable()->index();
            $table->string('status', 30)->default('New')->index(); // New | Contacted | Qualified | Converted | Rejected
            $table->unsignedBigInteger('assigned_staff_id')->nullable();
            $table->string('assigned_staff_name')->nullable();
            $table->foreignId('matched_crm_customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('matched_by', 30)->default('created_new'); // phone | email | created_new
            $table->json('payload')->nullable();
            $table->boolean('consent_accepted')->default(false);
            $table->string('utm_source')->nullable();
            $table->string('utm_medium')->nullable();
            $table->string('utm_campaign')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_lead_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('assignment_mode', 30)->default('manual');
            $table->unsignedBigInteger('default_staff_id')->nullable();
            $table->json('section_assignees')->nullable();
            $table->boolean('notify_on_new_lead')->default(true);
            $table->json('notify_channels')->nullable();
            $table->json('duplicate_detection')->nullable();
            $table->unsignedInteger('retention_days')->default(365);
            $table->boolean('consent_required_by_default')->default(true);
            $table->string('consent_default_text')->nullable();
            $table->boolean('auto_add_to_crm')->default(true);
            $table->boolean('spam_protection_enabled')->default(true);
            $table->boolean('honeypot_enabled')->default(true);
            $table->string('default_success_message')->nullable();
            $table->string('default_redirect_url')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_ab_experiments', function (Blueprint $table): void {
            $table->string('id', 64)->primary();
            $table->string('name');
            $table->foreignId('landing_page_id')->constrained('landing_pages')->cascadeOnDelete();
            $table->string('landing_page_name');
            $table->string('landing_page_slug');
            $table->string('website_section', 40)->default('General');
            $table->string('testable_element', 60);
            $table->string('version_a_label')->default('Version A (Original)');
            $table->string('version_b_label')->default('Version B (Variant)');
            $table->text('version_a_summary')->nullable();
            $table->text('version_b_summary')->nullable();
            $table->json('variant_b_blocks')->nullable();
            $table->unsignedTinyInteger('traffic_split_percent')->default(50);
            $table->string('start_date', 40);
            $table->string('end_date', 40)->nullable();
            $table->string('target_audience', 40)->default('All Visitors');
            $table->string('conversion_goal', 40)->default('Order Completed');
            $table->string('status', 20)->default('Draft'); // Draft | Running | Paused | Completed
            $table->string('winner', 5)->nullable(); // A | B
            $table->boolean('winner_applied')->default(false);
            $table->json('metrics')->nullable();
            $table->string('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('landing_analytics_events', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('landing_page_id')->nullable()->constrained('landing_pages')->nullOnDelete();
            $table->string('slug')->nullable()->index();
            $table->string('event_type', 40)->index();
            $table->string('variant', 5)->default('A');
            $table->string('traffic_source', 40)->default('Direct');
            $table->string('device', 20)->default('desktop');
            $table->string('utm_source')->nullable();
            $table->string('utm_campaign')->nullable();
            $table->string('visitor_id', 80)->nullable();
            $table->string('session_id', 80)->nullable();
            $table->unsignedBigInteger('product_id')->nullable();
            $table->unsignedBigInteger('order_id')->nullable();
            $table->decimal('revenue', 12, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('landing_analytics_events');
        Schema::dropIfExists('landing_ab_experiments');
        Schema::dropIfExists('landing_lead_settings');
        Schema::dropIfExists('landing_leads');
        Schema::dropIfExists('landing_forms');
        Schema::dropIfExists('landing_templates');
        Schema::dropIfExists('landing_redirects');
        Schema::dropIfExists('landing_page_versions');
        Schema::dropIfExists('landing_pages');
        Schema::dropIfExists('media_records');
    }
};
