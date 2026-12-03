<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('integration_providers', function (Blueprint $table): void {
            $table->id();
            $table->string('provider_key', 60)->unique(); // steadfast | pathao | redx | bkash | nagad | sslcommerz | whatsapp | sms | smtp
            $table->string('category', 40);
            $table->string('display_name');
            $table->boolean('enabled')->default(false);
            $table->string('mode', 20)->default('Sandbox'); // Sandbox | Live
            $table->text('encrypted_credentials')->nullable();
            $table->timestamp('last_verified_at')->nullable();
            $table->string('last_status', 40)->default('Disconnected');
            $table->timestamps();
        });

        Schema::create('api_key_records', function (Blueprint $table): void {
            $table->id();
            $table->string('key_id', 60)->unique();
            $table->string('name');
            $table->string('provider', 60)->default('External Storefront');
            $table->string('key_prefix', 20);
            $table->string('token_hash', 128)->unique();
            $table->json('permissions');
            $table->string('status', 20)->default('Active');
            $table->unsignedBigInteger('usage_count')->default(0);
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->string('created_by');
            $table->timestamps();
        });

        Schema::create('webhook_deliveries', function (Blueprint $table): void {
            $table->id();
            $table->string('delivery_id', 60)->unique();
            $table->string('event', 80);
            $table->string('destination_url');
            $table->string('idempotency_key', 100)->index();
            $table->integer('http_status')->nullable();
            $table->integer('attempts')->default(1);
            $table->string('status', 30)->default('Delivered');
            $table->text('error_message')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_deliveries');
        Schema::dropIfExists('api_key_records');
        Schema::dropIfExists('integration_providers');
    }
};
