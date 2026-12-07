<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // CRITICAL: notification_templates MUST be created BEFORE customer_alerts
        Schema::create('notification_templates', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 80)->unique();
            $table->string('name', 160);
            $table->string('channel', 30)->default('sms'); // sms | whatsapp | email | in_app
            $table->string('event_key', 80)->index(); // order_placed | order_shipped | otp | abandoned_cart | booking_confirmed
            $table->string('subject')->nullable();
            $table->text('body_en');
            $table->text('body_bn')->nullable();
            $table->json('variables')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('customer_alerts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('template_id')->nullable()->constrained('notification_templates')->nullOnDelete();
            $table->string('channel', 30)->default('sms');
            $table->string('recipient_phone', 30)->nullable()->index();
            $table->string('recipient_email')->nullable();
            $table->string('alert_type', 60)->index();
            $table->text('rendered_message');
            $table->string('status', 30)->default('Queued')->index(); // Queued | Sent | Delivered | Failed
            $table->text('provider_error')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();
        });

        Schema::create('website_sections', function (Blueprint $table): void {
            $table->id();
            $table->string('section_key', 80)->unique();
            $table->string('division', 40)->default('All'); // All | Dress | Skincare | Beauty Parlour
            $table->string('title', 160);
            $table->string('subtitle')->nullable();
            $table->json('config')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('website_banners', function (Blueprint $table): void {
            $table->id();
            $table->string('title', 160);
            $table->string('division', 40)->default('All');
            $table->string('placement', 60)->default('hero'); // hero | promo | sidebar
            $table->string('image_url');
            $table->string('mobile_image_url')->nullable();
            $table->string('cta_label', 80)->nullable();
            $table->string('cta_url')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('newsletter_subscribers', function (Blueprint $table): void {
            $table->id();
            $table->string('email')->unique();
            $table->string('name', 120)->nullable();
            $table->string('source', 60)->default('website');
            $table->string('status', 30)->default('Subscribed');
            $table->timestamp('subscribed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('contact_inquiries', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 120);
            $table->string('phone', 30)->nullable();
            $table->string('email')->nullable();
            $table->string('subject', 180)->nullable();
            $table->text('message');
            $table->string('status', 30)->default('Open'); // Open | Replied | Closed
            $table->text('admin_reply')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_inquiries');
        Schema::dropIfExists('newsletter_subscribers');
        Schema::dropIfExists('website_banners');
        Schema::dropIfExists('website_sections');
        Schema::dropIfExists('customer_alerts');
        Schema::dropIfExists('notification_templates');
    }
};
