<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table): void {
            $table->id();
            $table->string('payment_ref', 80)->unique();
            $table->string('payable_type', 40)->index(); // order | beauty_booking | showroom
            $table->unsignedBigInteger('payable_id')->index();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('method', 40); // COD | bKash | Nagad | Rocket | Bank Transfer | Card | SSLCommerz
            $table->string('gateway_trx_id', 120)->nullable()->index();
            $table->string('idempotency_key', 120)->unique();
            $table->decimal('amount', 12, 2);
            $table->string('currency', 10)->default('BDT');
            $table->boolean('is_advance')->default(false);
            $table->boolean('callback_verified')->default(false);
            $table->json('raw_callback')->nullable();
            $table->string('status', 30)->default('Pending')->index(); // Pending | Verified | Failed | Refunded
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('payment_refunds', function (Blueprint $table): void {
            $table->id();
            $table->string('refund_ref', 80)->unique();
            $table->foreignId('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('method', 40);
            $table->text('reason')->nullable();
            $table->string('status', 30)->default('Pending'); // Pending | Approved | Processed | Rejected
            $table->string('processed_by')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('accounts', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->string('type', 30); // Asset | Liability | Equity | Income | Expense
            $table->string('sub_type', 40)->nullable(); // Cash | Bank | Mobile Banking | Receivable | Payable
            $table->decimal('current_balance', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('journal_entries', function (Blueprint $table): void {
            $table->id();
            $table->string('entry_no', 60)->unique();
            $table->date('entry_date');
            $table->string('reference_type', 40)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('division', 40)->default('All');
            $table->text('description');
            $table->string('status', 20)->default('Posted'); // Draft | Posted
            $table->string('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('journal_entry_lines', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('journal_entry_id')->constrained('journal_entries')->cascadeOnDelete();
            $table->foreignId('account_id')->constrained('accounts')->restrictOnDelete();
            $table->decimal('debit', 14, 2)->default(0);
            $table->decimal('credit', 14, 2)->default(0);
            $table->string('memo')->nullable();
            $table->timestamps();
        });

        Schema::create('expenses', function (Blueprint $table): void {
            $table->id();
            $table->string('expense_no', 60)->unique();
            $table->string('division', 40)->default('All');
            $table->string('category', 100);
            $table->string('title');
            $table->string('vendor')->nullable();
            $table->decimal('amount', 12, 2);
            $table->string('payment_method', 40)->default('Cash');
            $table->foreignId('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->date('expense_date');
            $table->string('receipt_url')->nullable();
            $table->text('notes')->nullable();
            $table->string('approved_by')->nullable();
            $table->timestamps();
        });

        Schema::create('loyalty_ledgers', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->integer('points_delta');
            $table->integer('balance_after');
            $table->string('type', 30); // Earn | Redeem | Referral | Adjustment | Expire
            $table->string('reference_type', 40)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('description')->nullable();
            $table->string('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('referral_records', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('referrer_customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('referred_customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('referral_code', 30);
            $table->integer('reward_points')->default(0);
            $table->string('status', 30)->default('Pending'); // Pending | Credited
            $table->timestamp('credited_at')->nullable();
            $table->timestamps();
        });

        Schema::create('coupons', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('title');
            $table->string('division', 40)->default('All'); // All | Dress | Skincare | Beauty Parlour
            $table->string('discount_type', 30)->default('percentage'); // percentage | fixed | free_delivery
            $table->decimal('discount_value', 10, 2)->default(0);
            $table->decimal('min_order_value', 10, 2)->default(0);
            $table->decimal('max_discount_amount', 10, 2)->nullable();
            $table->integer('usage_limit')->nullable();
            $table->integer('used_count')->default(0);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->string('status', 20)->default('Active');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('referral_records');
        Schema::dropIfExists('loyalty_ledgers');
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('journal_entry_lines');
        Schema::dropIfExists('journal_entries');
        Schema::dropIfExists('accounts');
        Schema::dropIfExists('payment_refunds');
        Schema::dropIfExists('payments');
    }
};
