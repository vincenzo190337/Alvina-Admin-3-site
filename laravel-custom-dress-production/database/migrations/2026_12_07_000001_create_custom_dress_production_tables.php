<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('custom_dress_designs', function (Blueprint $table) {
            $table->id();
            $table->string('design_code', 60)->unique();
            $table->string('design_name', 180);
            $table->string('category', 100)->default('Custom Dress');
            $table->string('fabric_type', 120)->nullable();
            $table->string('work_type', 120)->nullable();
            $table->string('image_url', 500)->nullable();
            $table->json('default_sizes')->nullable();
            $table->json('pant_options')->nullable();
            $table->decimal('default_selling_price', 12, 2)->default(0);
            $table->decimal('default_material_cost', 12, 2)->default(0);
            $table->decimal('default_karigor_rate', 12, 2)->default(0);
            $table->decimal('default_tailor_rate', 12, 2)->default(0);
            $table->unsignedInteger('estimated_production_days')->default(5);
            $table->enum('status', ['Active', 'Archived'])->default('Active')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('custom_dress_customer_addresses', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('crm_customer_id')->nullable()->index();
            $table->string('phone', 25)->index();
            $table->string('customer_name', 180);
            $table->string('label', 60)->default('Home');
            $table->string('area_zone', 30)->default('dhaka');
            $table->text('full_address');
            $table->string('thana_upazila', 120)->nullable();
            $table->string('district', 120)->nullable();
            $table->boolean('is_default')->default(false);
            $table->timestamp('confirmed_at')->nullable();
            $table->unsignedBigInteger('confirmed_by')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_code', 60)->unique();
            $table->date('order_date')->index();
            $table->enum('order_source', ['Facebook Page', 'Website', 'WhatsApp', 'Manual'])->index();
            $table->unsignedBigInteger('crm_customer_id')->nullable()->index();
            $table->string('customer_name', 180);
            $table->string('customer_phone', 25)->index();
            $table->string('secondary_phone', 25)->nullable();
            $table->foreignId('confirmed_address_id')->nullable()->constrained('custom_dress_customer_addresses')->nullOnDelete();
            $table->text('confirmed_full_address')->nullable();
            $table->timestamp('address_confirmed_at')->nullable();
            $table->unsignedBigInteger('address_confirmed_by')->nullable();
            $table->string('delivery_zone', 30)->default('dhaka');
            $table->enum('priority', ['Normal', 'Urgent', 'VIP'])->default('Normal')->index();
            $table->date('expected_delivery_date')->nullable()->index();
            $table->unsignedInteger('total_quantity')->default(0);
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('discount_amount', 12, 2)->default(0);
            $table->decimal('advance_paid', 12, 2)->default(0);
            $table->decimal('delivery_charge', 12, 2)->default(0);
            $table->decimal('grand_total', 12, 2)->default(0);
            $table->decimal('due_amount', 12, 2)->default(0);
            $table->string('status', 50)->default('Draft')->index();
            $table->string('courier_name', 120)->nullable();
            $table->string('courier_tracking_number', 120)->nullable()->index();
            $table->string('courier_status', 50)->default('Not Booked')->index();
            $table->unsignedBigInteger('linked_order_id')->nullable()->index();
            $table->unsignedBigInteger('latest_invoice_id')->nullable()->index();
            $table->boolean('is_duplicate_phone')->default(false);
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->unsignedBigInteger('updated_by')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('custom_dress_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('design_id')->nullable()->constrained('custom_dress_designs')->nullOnDelete();
            $table->string('design_code', 60)->index();
            $table->string('design_name', 180);
            $table->string('image_url', 500)->nullable();
            $table->unsignedInteger('quantity');
            $table->string('dress_size', 40)->nullable();
            $table->string('pant_size', 60)->nullable();
            $table->string('pant_length', 40)->nullable();
            $table->text('custom_measurements')->nullable();
            $table->decimal('unit_price', 12, 2)->default(0);
            $table->decimal('line_total', 12, 2)->default(0);
            $table->decimal('material_cost_per_piece', 12, 2)->default(0);
            $table->decimal('karigor_rate_snapshot', 12, 2)->default(0);
            $table->decimal('tailor_rate_snapshot', 12, 2)->default(0);
            $table->unsignedInteger('karigor_assigned_qty')->default(0);
            $table->unsignedInteger('karigor_sent_qty')->default(0);
            $table->unsignedInteger('karigor_accepted_qty')->default(0);
            $table->unsignedInteger('karigor_rejected_qty')->default(0);
            $table->unsignedInteger('tailor_assigned_qty')->default(0);
            $table->unsignedInteger('tailor_sent_qty')->default(0);
            $table->unsignedInteger('tailor_accepted_qty')->default(0);
            $table->unsignedInteger('tailor_rejected_qty')->default(0);
            $table->unsignedInteger('qc_approved_qty')->default(0);
            $table->unsignedInteger('qc_rejected_qty')->default(0);
            $table->unsignedInteger('invoiced_qty')->default(0);
            $table->string('item_status', 50)->default('Draft')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('karigors', function (Blueprint $table) {
            $table->id();
            $table->string('karigor_code', 40)->unique();
            $table->string('name', 150);
            $table->string('phone', 25)->index();
            $table->text('address')->nullable();
            $table->string('specialty', 80)->default('Handwork');
            $table->decimal('default_rate_per_piece', 12, 2)->default(450);
            $table->string('bkash_number', 25)->nullable();
            $table->string('nagad_number', 25)->nullable();
            $table->string('bank_account', 120)->nullable();
            $table->enum('status', ['Active', 'Inactive'])->default('Active')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_production_assignments', function (Blueprint $table) {
            $table->id();
            $table->string('assignment_code', 60)->unique();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('custom_dress_order_items')->cascadeOnDelete();
            $table->foreignId('karigor_id')->constrained('karigors')->restrictOnDelete();
            $table->string('design_code', 60);
            $table->string('design_name', 180);
            $table->unsignedInteger('assigned_quantity');
            $table->unsignedInteger('sent_quantity')->default(0);
            $table->unsignedInteger('accepted_quantity')->default(0);
            $table->unsignedInteger('rejected_quantity')->default(0);
            $table->unsignedInteger('pending_quantity');
            $table->decimal('agreed_rate_per_piece', 12, 2);
            $table->decimal('payable_earned', 12, 2)->default(0);
            $table->date('assigned_date')->index();
            $table->timestamp('sent_date')->nullable();
            $table->date('expected_completion_date')->nullable();
            $table->string('status', 40)->default('Assigned')->index();
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_production_receivings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assignment_id')->constrained('custom_dress_production_assignments')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('custom_dress_order_items')->cascadeOnDelete();
            $table->foreignId('karigor_id')->constrained('karigors')->restrictOnDelete();
            $table->dateTime('received_date')->index();
            $table->unsignedInteger('received_quantity');
            $table->unsignedInteger('accepted_quantity');
            $table->unsignedInteger('rejected_quantity')->default(0);
            $table->string('condition_status', 60)->default('Passed');
            $table->text('rejection_reason')->nullable();
            $table->unsignedBigInteger('received_by')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('karigor_payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_code', 60)->unique();
            $table->foreignId('karigor_id')->constrained('karigors')->restrictOnDelete();
            $table->dateTime('payment_date')->index();
            $table->unsignedInteger('pieces_covered')->default(0);
            $table->decimal('amount', 12, 2);
            $table->string('payment_method', 50);
            $table->unsignedBigInteger('bank_mfs_account_id')->nullable();
            $table->string('reference_no', 100)->nullable();
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->unsignedBigInteger('finance_expense_id')->nullable()->index();
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('paid_by')->nullable();
            $table->timestamps();
        });

        Schema::create('tailors', function (Blueprint $table) {
            $table->id();
            $table->string('tailor_code', 40)->unique();
            $table->string('name', 150);
            $table->string('phone', 25)->index();
            $table->string('shop_or_location', 200)->nullable();
            $table->string('specialty', 120)->default('Custom Dress & Finishing');
            $table->decimal('default_rate_per_piece', 12, 2)->default(350);
            $table->string('bkash_number', 25)->nullable();
            $table->enum('status', ['Active', 'Inactive'])->default('Active')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_tailor_assignments', function (Blueprint $table) {
            $table->id();
            $table->string('assignment_code', 60)->unique();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('custom_dress_order_items')->cascadeOnDelete();
            $table->foreignId('tailor_id')->constrained('tailors')->restrictOnDelete();
            $table->string('design_code', 60);
            $table->string('design_name', 180);
            $table->unsignedInteger('assigned_quantity');
            $table->unsignedInteger('sent_quantity')->default(0);
            $table->unsignedInteger('accepted_quantity')->default(0);
            $table->unsignedInteger('rejected_quantity')->default(0);
            $table->unsignedInteger('pending_quantity');
            $table->decimal('agreed_rate_per_piece', 12, 2);
            $table->decimal('payable_earned', 12, 2)->default(0);
            $table->date('assigned_date')->index();
            $table->timestamp('sent_date')->nullable();
            $table->date('expected_completion_date')->nullable();
            $table->string('status', 40)->default('Assigned')->index();
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_tailor_receivings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assignment_id')->constrained('custom_dress_tailor_assignments')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('custom_dress_order_items')->cascadeOnDelete();
            $table->foreignId('tailor_id')->constrained('tailors')->restrictOnDelete();
            $table->dateTime('received_date')->index();
            $table->unsignedInteger('received_quantity');
            $table->unsignedInteger('accepted_quantity');
            $table->unsignedInteger('rejected_quantity')->default(0);
            $table->string('condition_status', 60)->default('Passed');
            $table->text('rejection_reason')->nullable();
            $table->unsignedBigInteger('received_by')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('tailor_payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_code', 60)->unique();
            $table->foreignId('tailor_id')->constrained('tailors')->restrictOnDelete();
            $table->dateTime('payment_date')->index();
            $table->unsignedInteger('pieces_covered')->default(0);
            $table->decimal('amount', 12, 2);
            $table->string('payment_method', 50);
            $table->unsignedBigInteger('bank_mfs_account_id')->nullable();
            $table->string('reference_no', 100)->nullable();
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->unsignedBigInteger('finance_expense_id')->nullable()->index();
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('paid_by')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_quality_checks', function (Blueprint $table) {
            $table->id();
            $table->string('qc_code', 60)->unique();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('custom_dress_order_items')->cascadeOnDelete();
            $table->dateTime('qc_date')->index();
            $table->unsignedInteger('checked_quantity');
            $table->unsignedInteger('passed_quantity');
            $table->unsignedInteger('failed_quantity')->default(0);
            $table->enum('status', ['Passed', 'Partial Pass', 'Failed', 'Rework Required'])->index();
            $table->json('checklist');
            $table->json('issue_photos')->nullable();
            $table->string('rework_destination', 40)->nullable();
            $table->unsignedBigInteger('checked_by')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_no', 60)->unique();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->string('order_code', 60)->index();
            $table->unsignedBigInteger('alvina_order_id')->nullable()->index();
            $table->string('customer_name', 180);
            $table->string('customer_phone', 25)->index();
            $table->text('confirmed_full_address');
            $table->string('delivery_zone', 30);
            $table->json('items_payload');
            $table->decimal('subtotal', 12, 2);
            $table->decimal('discount_amount', 12, 2)->default(0);
            $table->decimal('advance_paid', 12, 2)->default(0);
            $table->decimal('delivery_charge', 12, 2)->default(0);
            $table->string('delivery_override_reason', 255)->nullable();
            $table->decimal('tax_amount', 12, 2)->default(0);
            $table->decimal('grand_total', 12, 2);
            $table->decimal('due_amount', 12, 2);
            $table->enum('payment_status', ['Paid', 'Partial', 'Unpaid'])->default('Unpaid')->index();
            $table->string('idempotency_key', 100)->nullable()->unique();
            $table->unsignedBigInteger('generated_by')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_cost_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('custom_dress_orders')->cascadeOnDelete();
            $table->foreignId('order_item_id')->constrained('custom_dress_order_items')->cascadeOnDelete()->unique();
            $table->decimal('selling_revenue', 12, 2)->default(0);
            $table->decimal('material_cost', 12, 2)->default(0);
            $table->decimal('karigor_cost', 12, 2)->default(0);
            $table->decimal('tailor_cost', 12, 2)->default(0);
            $table->decimal('accessories_cost', 12, 2)->default(0);
            $table->decimal('other_production_cost', 12, 2)->default(0);
            $table->decimal('total_direct_cost', 12, 2)->default(0);
            $table->decimal('gross_margin', 12, 2)->default(0);
            $table->decimal('gross_margin_percent', 6, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_import_logs', function (Blueprint $table) {
            $table->id();
            $table->string('file_name', 255);
            $table->unsignedInteger('total_rows')->default(0);
            $table->unsignedInteger('imported_count')->default(0);
            $table->unsignedInteger('skipped_duplicates')->default(0);
            $table->json('error_rows')->nullable();
            $table->unsignedBigInteger('imported_by')->nullable();
            $table->timestamps();
        });

        Schema::create('custom_dress_settings', function (Blueprint $table) {
            $table->id();
            $table->string('order_prefix', 20)->default('CDP-');
            $table->string('invoice_prefix', 20)->default('INV-CDP-');
            $table->decimal('default_karigor_rate', 12, 2)->default(450);
            $table->decimal('default_tailor_rate', 12, 2)->default(350);
            $table->decimal('default_material_cost', 12, 2)->default(1200);
            $table->boolean('allow_partial_production')->default(true);
            $table->boolean('allow_partial_receiving')->default(true);
            $table->boolean('require_qc_before_billing')->default(true);
            $table->boolean('require_manual_address_before_billing')->default(true);
            $table->boolean('allow_over_receiving_with_warning')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('custom_dress_settings');
        Schema::dropIfExists('custom_dress_import_logs');
        Schema::dropIfExists('custom_dress_cost_records');
        Schema::dropIfExists('custom_dress_invoices');
        Schema::dropIfExists('custom_dress_quality_checks');
        Schema::dropIfExists('tailor_payments');
        Schema::dropIfExists('custom_dress_tailor_receivings');
        Schema::dropIfExists('custom_dress_tailor_assignments');
        Schema::dropIfExists('tailors');
        Schema::dropIfExists('karigor_payments');
        Schema::dropIfExists('custom_dress_production_receivings');
        Schema::dropIfExists('custom_dress_production_assignments');
        Schema::dropIfExists('karigors');
        Schema::dropIfExists('custom_dress_order_items');
        Schema::dropIfExists('custom_dress_orders');
        Schema::dropIfExists('custom_dress_customer_addresses');
        Schema::dropIfExists('custom_dress_designs');
    }
};
