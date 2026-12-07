<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('marketing_campaigns', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('name', 160);
            $table->string('channel', 40)->default('whatsapp'); // sms | whatsapp | email | social
            $table->string('division', 40)->default('All');
            $table->string('utm_campaign', 120)->nullable();
            $table->decimal('budget', 12, 2)->default(0);
            $table->decimal('spend', 12, 2)->default(0);
            $table->unsignedInteger('recipients_count')->default(0);
            $table->string('status', 30)->default('Draft'); // Draft | Scheduled | Running | Completed
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamps();
        });

        Schema::create('support_tickets', function (Blueprint $table): void {
            $table->id();
            $table->string('ticket_no', 60)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_phone', 30)->nullable()->index();
            $table->string('channel', 30)->default('web_chat'); // web_chat | whatsapp | ai_support
            $table->string('subject', 180)->nullable();
            $table->json('messages')->nullable();
            $table->string('status', 30)->default('Open'); // Open | Pending | Resolved | Closed
            $table->timestamps();
        });

        Schema::create('store_transfers', function (Blueprint $table): void {
            $table->id();
            $table->string('transfer_no', 60)->unique();
            $table->foreignId('from_store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->foreignId('to_store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->json('items');
            $table->string('status', 30)->default('Pending'); // Pending | In Transit | Completed
            $table->string('created_by', 120)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('tax_rules', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 100);
            $table->string('division', 40)->default('All');
            $table->decimal('rate_pct', 5, 2)->default(0);
            $table->boolean('is_inclusive')->default(true);
            $table->boolean('is_active')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tax_rules');
        Schema::dropIfExists('store_transfers');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('marketing_campaigns');
    }
};
