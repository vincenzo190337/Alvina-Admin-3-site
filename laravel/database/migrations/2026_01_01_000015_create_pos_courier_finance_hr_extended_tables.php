<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('cashier_sessions', function (Blueprint $table): void {
            $table->id();
            $table->string('session_no', 60)->unique();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->unsignedBigInteger('cashier_user_id')->nullable()->index();
            $table->string('staff_name', 120);
            $table->string('staff_type', 40)->default('Cashier');
            $table->string('cashier_role', 80)->default('POS Cashier');
            $table->string('shift_label', 80)->default('Regular Shift');
            $table->decimal('opening_cash', 14, 2)->default(0);
            $table->decimal('expected_cash', 14, 2)->default(0);
            $table->decimal('closing_cash', 14, 2)->nullable();
            $table->json('cash_deposits')->nullable();
            $table->json('adjustments')->nullable();
            $table->json('sold_order_ids')->nullable();
            $table->string('status', 30)->default('Open')->index(); // Open | Pending Approval | Closed
            $table->string('approved_by', 120)->nullable();
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('pos_held_bills', function (Blueprint $table): void {
            $table->id();
            $table->string('bill_ref', 60)->unique();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->unsignedBigInteger('staff_user_id')->nullable()->index();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name', 120)->nullable();
            $table->string('customer_phone', 30)->nullable();
            $table->json('items');
            $table->decimal('discount', 12, 2)->default(0);
            $table->text('note')->nullable();
            $table->string('status', 30)->default('Held')->index(); // Held | Resumed | Cancelled
            $table->timestamps();
        });

        Schema::create('return_refunds', function (Blueprint $table): void {
            $table->id();
            $table->string('return_ref_id', 60)->unique();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('order_number', 60)->nullable()->index();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name', 120);
            $table->string('customer_phone', 30)->index();
            $table->string('product_name');
            $table->string('product_code', 80)->nullable();
            $table->unsignedInteger('quantity')->default(1);
            $table->string('division', 40)->default('Dress'); // Dress | Skincare | Beauty Parlour
            $table->json('items')->nullable();
            $table->decimal('refund_amount', 12, 2)->default(0);
            $table->string('refund_method', 40)->default('bKash'); // bKash | Nagad | Bank | Store Credit
            $table->text('reason');
            $table->string('status', 30)->default('Pending')->index(); // Pending | Approved | Refunded | Rejected
            $table->string('workflow_status', 40)->default('Requested')->index();
            $table->string('parcel_status', 40)->nullable();
            $table->string('product_condition', 40)->nullable();
            $table->boolean('inventory_processed')->default(false);
            $table->string('source', 30)->default('Admin'); // Website | Admin | POS
            $table->string('approved_by', 120)->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
        });

        Schema::create('returned_inspections', function (Blueprint $table): void {
            $table->id();
            $table->string('inspection_code', 60)->unique();
            $table->foreignId('order_exchange_id')->nullable()->constrained('order_exchanges')->nullOnDelete();
            $table->string('exchange_number', 60)->nullable()->index();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('order_number', 60)->nullable()->index();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name');
            $table->string('sku', 80)->nullable();
            $table->string('size', 40)->nullable();
            $table->string('color', 60)->nullable();
            $table->unsignedInteger('qty')->default(1);
            $table->string('condition', 40)->default('Pending Inspection')->index();
            $table->boolean('stock_reentered')->default(false);
            $table->string('warehouse_name', 120)->nullable();
            $table->string('inspected_by', 120)->nullable();
            $table->timestamp('inspected_at')->nullable();
            $table->string('approved_by', 120)->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('courier_manifests', function (Blueprint $table): void {
            $table->id();
            $table->string('manifest_number', 60)->unique();
            $table->date('manifest_date');
            $table->string('courier_code', 40)->index();
            $table->string('courier_name', 100);
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->string('pickup_location', 160)->nullable();
            $table->json('shipment_ids')->nullable();
            $table->unsignedInteger('shipment_count')->default(0);
            $table->decimal('total_cod', 14, 2)->default(0);
            $table->string('status', 30)->default('Draft')->index(); // Draft | Ready | Handed Over
            $table->string('handover_staff', 120)->nullable();
            $table->timestamp('handover_time')->nullable();
            $table->boolean('handover_confirmed')->default(false);
            $table->string('created_by', 120)->nullable();
            $table->timestamps();
        });

        Schema::create('courier_delivery_exceptions', function (Blueprint $table): void {
            $table->id();
            $table->string('exception_code', 60)->unique();
            $table->string('case_kind', 30)->default('exception')->index(); // failed_delivery | exception
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('order_number', 60)->nullable()->index();
            $table->foreignId('shipment_id')->nullable()->constrained('shipments')->nullOnDelete();
            $table->string('courier_code', 40)->index();
            $table->string('courier_name', 100);
            $table->string('customer_name', 120)->nullable();
            $table->string('customer_phone', 30)->nullable();
            $table->string('exception_type', 80);
            $table->text('reason');
            $table->unsignedTinyInteger('attempt_count')->default(1);
            $table->timestamp('last_attempt_at')->nullable();
            $table->string('contact_status', 60)->default('Not Contacted');
            $table->string('next_action', 60)->default('Contact Customer');
            $table->string('assigned_staff', 120)->nullable();
            $table->string('resolution_status', 30)->default('Open')->index(); // Open | In Progress | Resolved | Escalated
            $table->text('resolution_notes')->nullable();
            $table->json('resolution_history')->nullable();
            $table->timestamps();
        });

        Schema::create('product_attribute_definitions', function (Blueprint $table): void {
            $table->id();
            $table->string('type', 40)->index(); // size | color | fabric | stitching | print_type | brand
            $table->string('division', 40)->default('All')->index(); // All | Dress | Skincare
            $table->string('name', 120);
            $table->string('code', 60)->nullable();
            $table->json('meta')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->unique(['type', 'division', 'name']);
        });

        Schema::create('bank_mfs_accounts', function (Blueprint $table): void {
            $table->id();
            $table->string('account_code', 40)->unique();
            $table->string('account_name', 120);
            $table->string('provider', 40)->index(); // Cash | Bank | bKash | Nagad | Rocket | Upay
            $table->string('account_number', 80)->nullable();
            $table->string('branch_or_routing', 120)->nullable();
            $table->string('account_type', 40)->default('Asset');
            $table->decimal('current_balance', 14, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });

        Schema::create('finance_budgets', function (Blueprint $table): void {
            $table->id();
            $table->string('period', 20)->index(); // YYYY-MM or YYYY
            $table->string('division', 40)->default('All');
            $table->string('category', 100);
            $table->decimal('budget_amount', 14, 2)->default(0);
            $table->decimal('spent_amount', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->unique(['period', 'division', 'category']);
        });

        Schema::create('payables_receivables', function (Blueprint $table): void {
            $table->id();
            $table->string('ref_no', 60)->unique();
            $table->string('direction', 20)->index(); // payable | receivable
            $table->string('party_name', 160);
            $table->string('party_phone', 30)->nullable();
            $table->string('reference_type', 40)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->decimal('total_amount', 14, 2)->default(0);
            $table->decimal('paid_amount', 14, 2)->default(0);
            $table->date('due_date')->nullable();
            $table->string('status', 30)->default('Open')->index(); // Open | Partial | Settled | Overdue
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('cash_movements', function (Blueprint $table): void {
            $table->id();
            $table->string('reference_no', 60)->unique();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->foreignId('bank_mfs_account_id')->nullable()->constrained('bank_mfs_accounts')->nullOnDelete();
            $table->string('direction', 16)->index(); // In | Out
            $table->string('category', 80);
            $table->decimal('amount', 14, 2);
            $table->text('notes')->nullable();
            $table->string('actor_name', 120)->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('payment_gateway_transactions', function (Blueprint $table): void {
            $table->id();
            $table->string('trx_ref', 80)->unique();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
            $table->string('provider', 40)->index(); // bkash | nagad | sslcommerz
            $table->string('merchant_invoice_id', 100)->index();
            $table->string('gateway_payment_id', 120)->nullable()->index();
            $table->string('gateway_trx_id', 120)->nullable()->index();
            $table->decimal('amount', 12, 2);
            $table->string('currency', 10)->default('BDT');
            $table->string('status', 40)->default('Initiated')->index(); // Initiated | Executed | Verified | Failed | Refunded
            $table->json('gateway_payload')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });

        Schema::create('hr_custom_roles', function (Blueprint $table): void {
            $table->id();
            $table->string('role_name', 80)->unique();
            $table->string('slug', 100)->unique();
            $table->text('description')->nullable();
            $table->json('allowed_page_ids')->nullable();
            $table->json('granted_permissions')->nullable();
            $table->json('module_matrix')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('hr_leave_quotas', function (Blueprint $table): void {
            $table->id();
            $table->string('role_or_grade', 80)->default('All');
            $table->unsignedSmallInteger('year');
            $table->unsignedTinyInteger('casual_days')->default(10);
            $table->unsignedTinyInteger('sick_days')->default(14);
            $table->unsignedTinyInteger('annual_days')->default(15);
            $table->unsignedTinyInteger('unpaid_max_days')->default(30);
            $table->boolean('carry_forward_enabled')->default(false);
            $table->timestamps();
            $table->unique(['role_or_grade', 'year']);
        });

        Schema::create('hr_activity_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('staff_member_id')->nullable()->constrained('staff_members')->nullOnDelete();
            $table->string('actor_name', 120);
            $table->string('action', 120);
            $table->string('target', 160)->nullable();
            $table->json('details')->nullable();
            $table->string('ip_address', 64)->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('store_sync_jobs', function (Blueprint $table): void {
            $table->id();
            $table->string('job_code', 60)->unique();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->string('sync_type', 60);
            $table->string('direction', 30)->default('bidirectional');
            $table->unsignedInteger('records_processed')->default(0);
            $table->unsignedInteger('records_failed')->default(0);
            $table->string('status', 30)->default('Completed')->index(); // Queued | Running | Completed | Failed
            $table->text('error_summary')->nullable();
            $table->json('payload')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('api_request_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('method', 12);
            $table->string('endpoint', 255)->index();
            $table->string('client_ip', 64)->nullable();
            $table->string('key_prefix', 24)->nullable();
            $table->unsignedSmallInteger('status_code')->default(200);
            $table->unsignedInteger('latency_ms')->default(0);
            $table->json('meta')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        Schema::create('api_error_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('source', 60)->index();
            $table->string('endpoint', 255);
            $table->unsignedSmallInteger('status_code')->default(500);
            $table->text('message');
            $table->json('context')->nullable();
            $table->string('status', 30)->default('Open')->index(); // Open | Resolved
            $table->string('resolved_by', 120)->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        if (! Schema::hasColumn('staff_members', 'store_id')) {
            Schema::table('staff_members', function (Blueprint $table): void {
                $table->foreignId('store_id')->nullable()->after('employee_id')->constrained('stores')->nullOnDelete();
                $table->string('custom_role_name', 80)->nullable()->after('role');
                $table->date('joining_date')->nullable()->after('employment_type');
                $table->string('reporting_manager', 120)->nullable()->after('joining_date');
                $table->string('work_location', 120)->nullable()->after('reporting_manager');
                $table->timestamp('last_login_at')->nullable()->after('status');
            });
        }

        if (! Schema::hasColumn('beauty_bookings', 'store_id')) {
            Schema::table('beauty_bookings', function (Blueprint $table): void {
                $table->foreignId('store_id')->nullable()->after('booking_code')->constrained('stores')->nullOnDelete();
                $table->string('branch_name', 120)->nullable()->after('store_id');
            });
        }

        if (! Schema::hasColumn('financial_transactions', 'from_account_id')) {
            Schema::table('financial_transactions', function (Blueprint $table): void {
                $table->unsignedBigInteger('from_account_id')->nullable()->after('payment_method');
                $table->unsignedBigInteger('to_account_id')->nullable()->after('from_account_id');
            });
        }

        if (! Schema::hasColumn('shipments', 'manifest_id')) {
            Schema::table('shipments', function (Blueprint $table): void {
                $table->unsignedBigInteger('manifest_id')->nullable()->after('order_id')->index();
                $table->unsignedBigInteger('pickup_request_id')->nullable()->after('manifest_id')->index();
                $table->string('provider_raw_status', 80)->nullable()->after('courier_status');
                $table->json('timeline')->nullable()->after('raw_response');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('shipments', 'manifest_id')) {
            Schema::table('shipments', function (Blueprint $table): void {
                $table->dropColumn(['manifest_id', 'pickup_request_id', 'provider_raw_status', 'timeline']);
            });
        }

        if (Schema::hasColumn('financial_transactions', 'from_account_id')) {
            Schema::table('financial_transactions', function (Blueprint $table): void {
                $table->dropColumn(['from_account_id', 'to_account_id']);
            });
        }

        if (Schema::hasColumn('beauty_bookings', 'store_id')) {
            Schema::table('beauty_bookings', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('store_id');
                $table->dropColumn('branch_name');
            });
        }

        if (Schema::hasColumn('staff_members', 'store_id')) {
            Schema::table('staff_members', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('store_id');
                $table->dropColumn(['custom_role_name', 'joining_date', 'reporting_manager', 'work_location', 'last_login_at']);
            });
        }

        Schema::dropIfExists('api_error_logs');
        Schema::dropIfExists('api_request_logs');
        Schema::dropIfExists('store_sync_jobs');
        Schema::dropIfExists('hr_activity_logs');
        Schema::dropIfExists('hr_leave_quotas');
        Schema::dropIfExists('hr_custom_roles');
        Schema::dropIfExists('payment_gateway_transactions');
        Schema::dropIfExists('cash_movements');
        Schema::dropIfExists('payables_receivables');
        Schema::dropIfExists('finance_budgets');
        Schema::dropIfExists('bank_mfs_accounts');
        Schema::dropIfExists('product_attribute_definitions');
        Schema::dropIfExists('courier_delivery_exceptions');
        Schema::dropIfExists('courier_manifests');
        Schema::dropIfExists('returned_inspections');
        Schema::dropIfExists('return_refunds');
        Schema::dropIfExists('pos_held_bills');
        Schema::dropIfExists('cashier_sessions');
    }
};
