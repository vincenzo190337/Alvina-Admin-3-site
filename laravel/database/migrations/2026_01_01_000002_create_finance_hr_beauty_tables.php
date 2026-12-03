<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('financial_transactions', function (Blueprint $table): void {
            $table->id();
            $table->string('reference_no', 80)->unique();
            $table->string('type', 40); // Income | Expense | Refund | Transfer | Settlement
            $table->string('division', 40)->default('All');
            $table->string('category', 100);
            $table->string('payment_method', 50);
            $table->decimal('amount', 14, 2);
            $table->decimal('fee', 10, 2)->default(0);
            $table->decimal('net_amount', 14, 2);
            $table->string('status', 30)->default('Completed');
            $table->text('notes')->nullable();
            $table->string('created_by')->nullable();
            $table->timestamp('transacted_at');
            $table->timestamps();
        });

        Schema::create('staff_members', function (Blueprint $table): void {
            $table->id();
            $table->string('employee_id', 40)->unique();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone', 30)->nullable();
            $table->string('role', 60)->default('Staff');
            $table->string('department', 80)->nullable();
            $table->string('designation', 80)->nullable();
            $table->string('employment_type', 40)->default('Full Time');
            $table->json('granted_permissions')->nullable();
            $table->string('status', 30)->default('Active');
            $table->decimal('salary_amount', 12, 2)->default(0);
            $table->string('password_hash');
            $table->timestamps();
        });

        Schema::create('beauty_bookings', function (Blueprint $table): void {
            $table->id();
            $table->string('booking_code', 50)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name');
            $table->string('customer_phone', 30);
            $table->string('service_name');
            $table->string('specialist_name')->nullable();
            $table->date('booking_date');
            $table->string('time_slot', 40);
            $table->decimal('service_fee', 10, 2);
            $table->decimal('advance_paid', 10, 2)->default(0);
            $table->string('status', 30)->default('Pending');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('beauty_bookings');
        Schema::dropIfExists('staff_members');
        Schema::dropIfExists('financial_transactions');
    }
};
