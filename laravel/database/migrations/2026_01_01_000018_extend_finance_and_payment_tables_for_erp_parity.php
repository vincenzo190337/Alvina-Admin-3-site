<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('payments')) {
            Schema::table('payments', function (Blueprint $table): void {
                if (! Schema::hasColumn('payments', 'sender_phone')) {
                    $table->string('sender_phone', 30)->nullable()->after('gateway_trx_id');
                }
                if (! Schema::hasColumn('payments', 'verified_by')) {
                    $table->string('verified_by', 120)->nullable()->after('status');
                }
                if (! Schema::hasColumn('payments', 'verified_at')) {
                    $table->timestamp('verified_at')->nullable()->after('verified_by');
                }
                if (! Schema::hasColumn('payments', 'verification_note')) {
                    $table->text('verification_note')->nullable()->after('verified_at');
                }
            });
        }

        if (Schema::hasTable('bank_mfs_accounts')) {
            Schema::table('bank_mfs_accounts', function (Blueprint $table): void {
                if (! Schema::hasColumn('bank_mfs_accounts', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'store_id')) {
                    $table->string('store_id', 60)->nullable()->after('frontend_id');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'kind')) {
                    $table->string('kind', 20)->default('MFS')->after('store_id');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'branch_address')) {
                    $table->string('branch_address', 200)->nullable()->after('branch_or_routing');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'routing_number')) {
                    $table->string('routing_number', 60)->nullable()->after('branch_address');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'swift_code')) {
                    $table->string('swift_code', 40)->nullable()->after('routing_number');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'logo_url')) {
                    $table->text('logo_url')->nullable()->after('swift_code');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'instructions')) {
                    $table->text('instructions')->nullable()->after('logo_url');
                }
                if (! Schema::hasColumn('bank_mfs_accounts', 'show_on_website')) {
                    $table->boolean('show_on_website')->default(true)->after('instructions');
                }
            });
        }

        if (Schema::hasTable('financial_transactions')) {
            Schema::table('financial_transactions', function (Blueprint $table): void {
                if (! Schema::hasColumn('financial_transactions', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('financial_transactions', 'party_name')) {
                    $table->string('party_name', 160)->nullable()->after('division');
                }
                if (! Schema::hasColumn('financial_transactions', 'party_phone')) {
                    $table->string('party_phone', 40)->nullable()->after('party_name');
                }
                if (! Schema::hasColumn('financial_transactions', 'reference_type')) {
                    $table->string('reference_type', 40)->nullable()->after('party_phone');
                }
                if (! Schema::hasColumn('financial_transactions', 'reference_id')) {
                    $table->string('reference_id', 80)->nullable()->after('reference_type');
                }
                if (! Schema::hasColumn('financial_transactions', 'order_id')) {
                    $table->string('order_id', 80)->nullable()->after('reference_id')->index();
                }
                if (! Schema::hasColumn('financial_transactions', 'reference_number')) {
                    $table->string('reference_number', 100)->nullable()->after('order_id');
                }
                if (! Schema::hasColumn('financial_transactions', 'account_ref')) {
                    $table->string('account_ref', 80)->nullable()->after('payment_method');
                }
                if (! Schema::hasColumn('financial_transactions', 'account_name')) {
                    $table->string('account_name', 140)->nullable()->after('account_ref');
                }
                if (! Schema::hasColumn('financial_transactions', 'trx_id')) {
                    $table->string('trx_id', 120)->nullable()->after('status');
                }
                if (! Schema::hasColumn('financial_transactions', 'receipt_name')) {
                    $table->string('receipt_name', 160)->nullable()->after('notes');
                }
                if (! Schema::hasColumn('financial_transactions', 'receipt_url')) {
                    $table->longText('receipt_url')->nullable()->after('receipt_name');
                }
                if (! Schema::hasColumn('financial_transactions', 'edited_by')) {
                    $table->string('edited_by', 120)->nullable()->after('created_by');
                }
                if (! Schema::hasColumn('financial_transactions', 'edited_at')) {
                    $table->timestamp('edited_at')->nullable()->after('edited_by');
                }
                if (! Schema::hasColumn('financial_transactions', 'reversed_at')) {
                    $table->timestamp('reversed_at')->nullable()->after('edited_at');
                }
                if (! Schema::hasColumn('financial_transactions', 'reversed_by')) {
                    $table->string('reversed_by', 120)->nullable()->after('reversed_at');
                }
            });
        }

        if (Schema::hasTable('expenses')) {
            Schema::table('expenses', function (Blueprint $table): void {
                if (! Schema::hasColumn('expenses', 'frontend_id')) {
                    $table->unsignedBigInteger('frontend_id')->nullable()->index()->after('id');
                }
                if (! Schema::hasColumn('expenses', 'store_id')) {
                    $table->string('store_id', 60)->nullable()->after('frontend_id');
                }
                if (! Schema::hasColumn('expenses', 'category_id')) {
                    $table->string('category_id', 80)->nullable()->after('category');
                }
                if (! Schema::hasColumn('expenses', 'account_ref')) {
                    $table->string('account_ref', 80)->nullable()->after('account_id');
                }
                if (! Schema::hasColumn('expenses', 'receipt_no')) {
                    $table->string('receipt_no', 100)->nullable()->after('payment_method');
                }
                if (! Schema::hasColumn('expenses', 'attachment_url')) {
                    $table->longText('attachment_url')->nullable()->after('receipt_url');
                }
                if (! Schema::hasColumn('expenses', 'receipt_file_name')) {
                    $table->string('receipt_file_name', 180)->nullable()->after('attachment_url');
                }
                if (! Schema::hasColumn('expenses', 'receipt_data_url')) {
                    $table->longText('receipt_data_url')->nullable()->after('receipt_file_name');
                }
                if (! Schema::hasColumn('expenses', 'status')) {
                    $table->string('status', 30)->default('Paid')->after('receipt_data_url');
                }
                if (! Schema::hasColumn('expenses', 'approval_status')) {
                    $table->string('approval_status', 30)->default('Approved')->index()->after('status');
                }
                if (! Schema::hasColumn('expenses', 'approval_date')) {
                    $table->string('approval_date', 40)->nullable()->after('approved_by');
                }
                if (! Schema::hasColumn('expenses', 'rejection_reason')) {
                    $table->text('rejection_reason')->nullable()->after('approval_date');
                }
                if (! Schema::hasColumn('expenses', 'created_by')) {
                    $table->string('created_by', 120)->nullable()->after('rejection_reason');
                }
            });
        }

        if (Schema::hasTable('accounts')) {
            Schema::table('accounts', function (Blueprint $table): void {
                if (! Schema::hasColumn('accounts', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('accounts', 'parent_account_id')) {
                    $table->string('parent_account_id', 80)->nullable()->after('sub_type');
                }
                if (! Schema::hasColumn('accounts', 'parent_account_name')) {
                    $table->string('parent_account_name', 140)->nullable()->after('parent_account_id');
                }
                if (! Schema::hasColumn('accounts', 'linked_bank_mfs_id')) {
                    $table->string('linked_bank_mfs_id', 80)->nullable()->after('parent_account_name');
                }
                if (! Schema::hasColumn('accounts', 'normal_balance')) {
                    $table->string('normal_balance', 20)->default('Debit')->after('linked_bank_mfs_id');
                }
                if (! Schema::hasColumn('accounts', 'opening_balance')) {
                    $table->decimal('opening_balance', 14, 2)->default(0)->after('normal_balance');
                }
                if (! Schema::hasColumn('accounts', 'description')) {
                    $table->text('description')->nullable()->after('opening_balance');
                }
                if (! Schema::hasColumn('accounts', 'is_system_default')) {
                    $table->boolean('is_system_default')->default(false)->after('is_active');
                }
            });
        }

        if (Schema::hasTable('journal_entries')) {
            Schema::table('journal_entries', function (Blueprint $table): void {
                if (! Schema::hasColumn('journal_entries', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('journal_entries', 'reference')) {
                    $table->string('reference', 120)->nullable()->after('entry_date');
                }
                if (! Schema::hasColumn('journal_entries', 'source_ref_id')) {
                    $table->string('source_ref_id', 100)->nullable()->index()->after('reference');
                }
                if (! Schema::hasColumn('journal_entries', 'total_debit')) {
                    $table->decimal('total_debit', 14, 2)->default(0)->after('status');
                }
                if (! Schema::hasColumn('journal_entries', 'total_credit')) {
                    $table->decimal('total_credit', 14, 2)->default(0)->after('total_debit');
                }
                if (! Schema::hasColumn('journal_entries', 'posted_at')) {
                    $table->timestamp('posted_at')->nullable()->after('created_by');
                }
                if (! Schema::hasColumn('journal_entries', 'reversed_at')) {
                    $table->timestamp('reversed_at')->nullable()->after('posted_at');
                }
            });
        }

        if (Schema::hasTable('journal_entry_lines')) {
            Schema::table('journal_entry_lines', function (Blueprint $table): void {
                if (! Schema::hasColumn('journal_entry_lines', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->after('id');
                }
                if (! Schema::hasColumn('journal_entry_lines', 'account_ref')) {
                    $table->string('account_ref', 80)->nullable()->after('account_id');
                }
                if (! Schema::hasColumn('journal_entry_lines', 'account_code')) {
                    $table->string('account_code', 40)->nullable()->after('account_ref');
                }
                if (! Schema::hasColumn('journal_entry_lines', 'account_name')) {
                    $table->string('account_name', 160)->nullable()->after('account_code');
                }
            });
        }

        if (Schema::hasTable('tax_rules')) {
            Schema::table('tax_rules', function (Blueprint $table): void {
                if (! Schema::hasColumn('tax_rules', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('tax_rules', 'tax_code')) {
                    $table->string('tax_code', 60)->nullable()->after('name');
                }
                if (! Schema::hasColumn('tax_rules', 'applies_to')) {
                    $table->string('applies_to', 60)->default('All Sales')->after('division');
                }
                if (! Schema::hasColumn('tax_rules', 'registration_bin')) {
                    $table->string('registration_bin', 80)->nullable()->after('applies_to');
                }
                if (! Schema::hasColumn('tax_rules', 'notes')) {
                    $table->text('notes')->nullable()->after('is_active');
                }
            });
        }

        if (Schema::hasTable('finance_budgets')) {
            try {
                Schema::table('finance_budgets', function (Blueprint $table): void {
                    $table->dropUnique('finance_budgets_period_division_category_unique');
                });
            } catch (\Throwable) {
                // Ignore if already dropped or different driver naming
            }

            Schema::table('finance_budgets', function (Blueprint $table): void {
                if (! Schema::hasColumn('finance_budgets', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('finance_budgets', 'title')) {
                    $table->string('title', 160)->nullable()->after('frontend_id');
                }
                if (! Schema::hasColumn('finance_budgets', 'period_type')) {
                    $table->string('period_type', 20)->default('Monthly')->after('period');
                }
                if (! Schema::hasColumn('finance_budgets', 'budget_type')) {
                    $table->string('budget_type', 30)->default('Expense Limit')->after('division');
                }
                if (! Schema::hasColumn('finance_budgets', 'alert_threshold_percent')) {
                    $table->decimal('alert_threshold_percent', 5, 2)->default(80)->after('spent_amount');
                }
                if (! Schema::hasColumn('finance_budgets', 'owner')) {
                    $table->string('owner', 120)->nullable()->after('alert_threshold_percent');
                }
                if (! Schema::hasColumn('finance_budgets', 'status')) {
                    $table->string('status', 20)->default('Active')->after('notes');
                }
            });
        }

        if (Schema::hasTable('payables_receivables')) {
            Schema::table('payables_receivables', function (Blueprint $table): void {
                if (! Schema::hasColumn('payables_receivables', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('payables_receivables', 'vendor_or_customer_type')) {
                    $table->string('vendor_or_customer_type', 50)->nullable()->after('direction');
                }
                if (! Schema::hasColumn('payables_receivables', 'business_category')) {
                    $table->string('business_category', 40)->default('All')->after('party_phone');
                }
                if (! Schema::hasColumn('payables_receivables', 'bill_or_invoice_date')) {
                    $table->date('bill_or_invoice_date')->nullable()->after('business_category');
                }
                if (! Schema::hasColumn('payables_receivables', 'linked_booking_id')) {
                    $table->string('linked_booking_id', 80)->nullable()->after('reference_id');
                }
                if (! Schema::hasColumn('payables_receivables', 'attachment_name')) {
                    $table->string('attachment_name', 180)->nullable()->after('linked_booking_id');
                }
                if (! Schema::hasColumn('payables_receivables', 'attachment_url')) {
                    $table->longText('attachment_url')->nullable()->after('attachment_name');
                }
                if (! Schema::hasColumn('payables_receivables', 'history')) {
                    $table->json('history')->nullable()->after('notes');
                }
            });
        }

        if (Schema::hasTable('cash_movements')) {
            Schema::table('cash_movements', function (Blueprint $table): void {
                if (! Schema::hasColumn('cash_movements', 'frontend_id')) {
                    $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                }
                if (! Schema::hasColumn('cash_movements', 'movement_type')) {
                    $table->string('movement_type', 40)->default('Cash In')->after('direction');
                }
                if (! Schema::hasColumn('cash_movements', 'business_category')) {
                    $table->string('business_category', 40)->default('All')->after('movement_type');
                }
                if (! Schema::hasColumn('cash_movements', 'counterparty')) {
                    $table->string('counterparty', 160)->nullable()->after('amount');
                }
                if (! Schema::hasColumn('cash_movements', 'bank_account_ref')) {
                    $table->string('bank_account_ref', 80)->nullable()->after('bank_mfs_account_id');
                }
            });
        }

        if (! Schema::hasTable('payment_method_configs')) {
            Schema::create('payment_method_configs', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('name', 120);
                $table->string('type', 60);
                $table->string('category', 40)->default('Other');
                $table->integer('display_order')->default(0);
                $table->boolean('enabled')->default(true);
                $table->boolean('show_on_website_checkout')->default(true);
                $table->boolean('show_on_pos')->default(true);
                $table->boolean('show_on_manual_order')->default(true);
                $table->string('linked_account_ref', 80)->nullable();
                $table->string('account_number', 80)->nullable();
                $table->string('account_title', 140)->nullable();
                $table->text('instructions')->nullable();
                $table->decimal('fee_percent', 6, 2)->default(0);
                $table->boolean('sandbox_mode')->default(true);
                $table->boolean('has_gateway_credentials')->default(false);
                $table->string('masked_store_id', 120)->nullable();
                $table->string('masked_api_key', 120)->nullable();
                $table->string('last_test_status', 40)->default('Not Tested');
                $table->timestamp('last_tested_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('finance_account_transfers')) {
            Schema::create('finance_account_transfers', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('transfer_code', 80)->unique();
                $table->date('transfer_date');
                $table->foreignId('from_account_id')->nullable()->constrained('bank_mfs_accounts')->nullOnDelete();
                $table->string('from_account_ref', 80)->nullable();
                $table->string('from_account_name', 140);
                $table->foreignId('to_account_id')->nullable()->constrained('bank_mfs_accounts')->nullOnDelete();
                $table->string('to_account_ref', 80)->nullable();
                $table->string('to_account_name', 140);
                $table->decimal('amount', 14, 2);
                $table->decimal('fee', 10, 2)->default(0);
                $table->string('reference_no', 100)->nullable();
                $table->text('notes')->nullable();
                $table->string('created_by', 120)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('finance_advances')) {
            Schema::create('finance_advances', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('advance_code', 80)->unique();
                $table->date('advance_date');
                $table->string('party_type', 30)->index(); // Customer | Supplier
                $table->string('party_name', 160);
                $table->string('party_phone', 40)->nullable();
                $table->string('business_category', 40)->default('All');
                $table->decimal('total_amount', 14, 2)->default(0);
                $table->decimal('adjusted_amount', 14, 2)->default(0);
                $table->decimal('refunded_amount', 14, 2)->default(0);
                $table->decimal('remaining_balance', 14, 2)->default(0);
                $table->string('payment_method', 60)->default('Cash');
                $table->string('account_ref', 80)->nullable();
                $table->string('reference_no', 100)->nullable();
                $table->string('status', 40)->default('Active')->index();
                $table->text('notes')->nullable();
                $table->json('history')->nullable();
                $table->string('created_by', 120)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('finance_categories')) {
            Schema::create('finance_categories', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('name', 120);
                $table->string('kind', 20)->default('Expense'); // Income | Expense
                $table->string('business_category', 40)->default('All');
                $table->text('description')->nullable();
                $table->boolean('is_default')->default(false);
                $table->string('status', 20)->default('Active');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('finance_income_entries')) {
            Schema::create('finance_income_entries', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('income_code', 80)->unique();
                $table->date('income_date');
                $table->string('title', 180);
                $table->string('category_id', 80)->nullable();
                $table->string('category_name', 120);
                $table->string('business_category', 40)->default('All');
                $table->string('source_party', 160);
                $table->string('payment_method', 60)->default('Cash');
                $table->string('account_ref', 80)->nullable();
                $table->decimal('amount', 14, 2)->default(0);
                $table->string('reference_no', 100)->nullable();
                $table->string('attachment_name', 180)->nullable();
                $table->longText('attachment_url')->nullable();
                $table->text('notes')->nullable();
                $table->string('created_by', 120)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('finance_reconciliations')) {
            Schema::create('finance_reconciliations', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('record_kind', 20)->default('batch')->index(); // record | batch
                $table->string('batch_code', 80)->nullable()->index();
                $table->date('recon_date');
                $table->string('channel', 80);
                $table->string('account_ref', 80)->nullable();
                $table->string('file_name', 180)->nullable();
                $table->string('gateway_ref_trx', 140)->nullable();
                $table->decimal('statement_total', 14, 2)->default(0);
                $table->decimal('system_total', 14, 2)->default(0);
                $table->decimal('difference', 14, 2)->default(0);
                $table->unsignedInteger('matched_count')->default(0);
                $table->unsignedInteger('unmatched_count')->default(0);
                $table->string('status', 40)->default('Pending')->index();
                $table->json('rows')->nullable();
                $table->string('verified_by', 120)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('tax_records')) {
            Schema::create('tax_records', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('period', 30)->index();
                $table->string('rule_id', 80)->nullable();
                $table->string('rule_name', 140);
                $table->decimal('rate_percent', 6, 2)->default(0);
                $table->decimal('taxable_sales', 14, 2)->default(0);
                $table->decimal('tax_collected', 14, 2)->default(0);
                $table->decimal('input_tax_credit', 14, 2)->default(0);
                $table->decimal('net_payable', 14, 2)->default(0);
                $table->string('challan_ref', 120)->nullable();
                $table->string('filed_at', 40)->nullable();
                $table->string('status', 30)->default('Calculated')->index(); // Calculated | Filed | Paid
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('tax_records');
        Schema::dropIfExists('finance_reconciliations');
        Schema::dropIfExists('finance_income_entries');
        Schema::dropIfExists('finance_categories');
        Schema::dropIfExists('finance_advances');
        Schema::dropIfExists('finance_account_transfers');
        Schema::dropIfExists('payment_method_configs');
    }
};
