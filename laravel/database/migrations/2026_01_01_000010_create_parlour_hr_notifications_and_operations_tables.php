<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('parlour_services', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('category_name', 100);
            $table->string('name_en');
            $table->string('name_bn')->nullable();
            $table->text('short_desc_en')->nullable();
            $table->text('short_desc_bn')->nullable();
            $table->longText('full_desc_en')->nullable();
            $table->longText('full_desc_bn')->nullable();
            $table->json('images')->nullable();
            $table->unsignedInteger('duration_minutes')->default(60);
            $table->unsignedInteger('buffer_minutes')->default(15);
            $table->decimal('price', 10, 2);
            $table->decimal('original_price', 10, 2)->nullable();
            $table->boolean('advance_required')->default(false);
            $table->decimal('advance_amount', 10, 2)->default(0);
            $table->boolean('is_bridal')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('parlour_packages', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name_en');
            $table->string('name_bn')->nullable();
            $table->json('service_ids');
            $table->decimal('price', 10, 2);
            $table->decimal('discount_price', 10, 2)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('parlour_artists', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_member_id')->nullable()->constrained('staff_members')->nullOnDelete();
            $table->string('name_en');
            $table->string('name_bn')->nullable();
            $table->string('specialty', 120)->nullable();
            $table->text('bio')->nullable();
            $table->string('avatar_url')->nullable();
            $table->string('branch_name')->nullable();
            $table->json('working_days')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('parlour_slots', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('artist_id')->nullable()->constrained('parlour_artists')->cascadeOnDelete();
            $table->date('slot_date')->index();
            $table->string('start_time', 16);
            $table->string('end_time', 16);
            $table->unsignedTinyInteger('capacity')->default(1);
            $table->unsignedTinyInteger('booked_count')->default(0);
            $table->boolean('is_blocked')->default(false);
            $table->timestamps();
        });

        Schema::create('parlour_before_after_gallery', function (Blueprint $table): void {
            $table->id();
            $table->string('title');
            $table->foreignId('parlour_service_id')->nullable()->constrained('parlour_services')->nullOnDelete();
            $table->foreignId('parlour_artist_id')->nullable()->constrained('parlour_artists')->nullOnDelete();
            $table->string('before_image_url');
            $table->string('after_image_url');
            $table->text('notes')->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        Schema::table('beauty_bookings', function (Blueprint $table): void {
            $table->foreignId('parlour_service_id')->nullable()->after('service_name')->constrained('parlour_services')->nullOnDelete();
            $table->foreignId('parlour_package_id')->nullable()->after('parlour_service_id')->constrained('parlour_packages')->nullOnDelete();
            $table->foreignId('parlour_artist_id')->nullable()->after('parlour_package_id')->constrained('parlour_artists')->nullOnDelete();
            $table->foreignId('parlour_slot_id')->nullable()->after('parlour_artist_id')->constrained('parlour_slots')->nullOnDelete();
            $table->string('payment_status', 30)->default('Pending')->after('advance_paid');
            $table->string('coupon_code', 60)->nullable()->after('payment_status');
            $table->decimal('discount_amount', 10, 2)->default(0)->after('coupon_code');
            $table->decimal('total_amount', 10, 2)->default(0)->after('discount_amount');
            $table->decimal('remaining_amount', 10, 2)->default(0)->after('total_amount');
            $table->string('source', 30)->default('Website')->after('status');
        });

        Schema::create('staff_attendances', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_member_id')->constrained('staff_members')->cascadeOnDelete();
            $table->date('work_date')->index();
            $table->timestamp('check_in_at')->nullable();
            $table->timestamp('check_out_at')->nullable();
            $table->string('status', 30)->default('Present'); // Present | Absent | Late | On Leave
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique(['staff_member_id', 'work_date']);
        });

        Schema::create('staff_leaves', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_member_id')->constrained('staff_members')->cascadeOnDelete();
            $table->string('leave_type', 40); // Casual | Sick | Annual | Unpaid
            $table->date('start_date');
            $table->date('end_date');
            $table->unsignedTinyInteger('days_count')->default(1);
            $table->text('reason')->nullable();
            $table->string('status', 30)->default('Pending'); // Pending | Approved | Rejected
            $table->string('reviewed_by')->nullable();
            $table->timestamps();
        });

        Schema::create('staff_payrolls', function (Blueprint $table): void {
            $table->id();
            $table->string('payroll_code', 60)->unique();
            $table->foreignId('staff_member_id')->constrained('staff_members')->cascadeOnDelete();
            $table->string('period_month', 20)->index(); // YYYY-MM
            $table->decimal('basic_salary', 12, 2)->default(0);
            $table->decimal('allowances', 12, 2)->default(0);
            $table->decimal('deductions', 12, 2)->default(0);
            $table->decimal('net_salary', 12, 2)->default(0);
            $table->string('payment_method', 40)->default('Bank');
            $table->string('status', 30)->default('Pending'); // Pending | Paid
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('notifications', function (Blueprint $table): void {
            $table->id();
            $table->string('channel', 30)->default('in_app'); // in_app | sms | email | whatsapp
            $table->string('recipient_type', 30)->default('admin'); // admin | customer | staff
            $table->unsignedBigInteger('recipient_id')->nullable();
            $table->string('recipient_target')->nullable();
            $table->string('title');
            $table->text('message');
            $table->string('category', 50)->default('general');
            $table->string('status', 30)->default('Queued')->index(); // Queued | Sent | Failed | Read
            $table->timestamp('read_at')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
        });

        Schema::create('operation_tasks', function (Blueprint $table): void {
            $table->id();
            $table->string('title');
            $table->string('division', 40)->default('All');
            $table->foreignId('assignee_staff_id')->nullable()->constrained('staff_members')->nullOnDelete();
            $table->string('priority', 20)->default('Normal'); // Low | Normal | High | Urgent
            $table->date('due_date')->nullable();
            $table->string('status', 30)->default('Pending'); // Pending | In Progress | Completed
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('activity_audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->string('actor_name');
            $table->string('actor_role', 60);
            $table->string('module', 60)->index();
            $table->string('action', 120);
            $table->string('subject_type', 80)->nullable();
            $table->string('subject_id', 64)->nullable();
            $table->json('changes')->nullable();
            $table->string('ip_address', 64)->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_audit_logs');
        Schema::dropIfExists('operation_tasks');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('staff_payrolls');
        Schema::dropIfExists('staff_leaves');
        Schema::dropIfExists('staff_attendances');
        Schema::table('beauty_bookings', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('parlour_slot_id');
            $table->dropConstrainedForeignId('parlour_artist_id');
            $table->dropConstrainedForeignId('parlour_package_id');
            $table->dropConstrainedForeignId('parlour_service_id');
            $table->dropColumn([
                'payment_status', 'coupon_code', 'discount_amount', 'total_amount', 'remaining_amount', 'source',
            ]);
        });
        Schema::dropIfExists('parlour_before_after_gallery');
        Schema::dropIfExists('parlour_slots');
        Schema::dropIfExists('parlour_artists');
        Schema::dropIfExists('parlour_packages');
        Schema::dropIfExists('parlour_services');
    }
};
