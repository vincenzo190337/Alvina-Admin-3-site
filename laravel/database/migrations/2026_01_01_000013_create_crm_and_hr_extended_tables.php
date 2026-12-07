<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('customer_segments', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('slug', 120)->unique();
            $table->text('description')->nullable();
            $table->json('rules')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('customer_tags', function (Blueprint $table): void {
            $table->id();
            $table->string('name', 80)->unique();
            $table->string('color', 30)->default('#A085AB');
            $table->timestamps();
        });

        Schema::create('customer_notes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('author_name', 120)->nullable();
            $table->text('note');
            $table->boolean('is_pinned')->default(false);
            $table->timestamps();
        });

        Schema::create('customer_feedback', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('type', 40)->default('Feedback'); // Feedback | Complaint | Dispute
            $table->unsignedTinyInteger('rating')->nullable();
            $table->text('message');
            $table->string('status', 30)->default('Open'); // Open | In Review | Resolved
            $table->text('resolution_notes')->nullable();
            $table->timestamps();
        });

        Schema::create('staff_shifts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_member_id')->constrained('staff_members')->cascadeOnDelete();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->string('shift_name', 80);
            $table->string('start_time', 16);
            $table->string('end_time', 16);
            $table->json('days_of_week')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('staff_commissions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_member_id')->constrained('staff_members')->cascadeOnDelete();
            $table->string('source_type', 40); // order | showroom_sale | beauty_booking
            $table->unsignedBigInteger('source_id');
            $table->decimal('base_amount', 12, 2);
            $table->decimal('commission_rate_pct', 5, 2)->default(0);
            $table->decimal('commission_amount', 12, 2);
            $table->string('status', 30)->default('Pending'); // Pending | Approved | Paid
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_commissions');
        Schema::dropIfExists('staff_shifts');
        Schema::dropIfExists('customer_feedback');
        Schema::dropIfExists('customer_notes');
        Schema::dropIfExists('customer_tags');
        Schema::dropIfExists('customer_segments');
    }
};
