<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasColumn('customers', 'is_affiliate')) {
            Schema::table('customers', function (Blueprint $table): void {
                $table->string('alt_phone', 30)->nullable()->after('phone');
                $table->text('avatar_url')->nullable()->after('email');
                $table->string('city', 100)->nullable()->after('district');
                $table->string('postal_code', 30)->nullable()->after('area');
                $table->string('customer_type', 30)->default('Regular')->after('postal_code');
                $table->string('preferred_category', 40)->nullable()->after('customer_type');
                $table->integer('returned_count')->default(0)->after('cancelled_count');
                $table->string('fraud_risk_score', 30)->default('Safe')->after('risk_level');
                $table->integer('risk_score')->default(0)->after('fraud_risk_score');
                $table->string('risk_reviewed_by', 120)->nullable()->after('risk_score');
                $table->timestamp('risk_reviewed_at')->nullable()->after('risk_reviewed_by');
                $table->text('risk_review_note')->nullable()->after('risk_reviewed_at');
                $table->json('tags')->nullable()->after('segment');
                $table->json('group_ids')->nullable()->after('tags');
                $table->string('status', 30)->default('Active')->index()->after('group_ids');
                $table->boolean('status_overridden')->default(false)->after('status');
                $table->string('source', 40)->default('Website')->after('status_overridden');
                $table->timestamp('archived_at')->nullable()->after('is_blacklisted');
                $table->string('archived_by', 120)->nullable()->after('archived_at');
                $table->timestamp('registered_at')->nullable()->after('archived_by');
                $table->timestamp('last_order_date')->nullable()->after('registered_at');
                $table->timestamp('last_login_at')->nullable()->after('last_order_date');
                $table->timestamp('last_activity_at')->nullable()->after('last_login_at');
                $table->string('birthday', 30)->nullable()->after('last_activity_at');
                $table->string('wedding_anniversary', 30)->nullable()->after('birthday');
                $table->text('notes')->nullable()->after('wedding_anniversary');
                $table->json('saved_addresses')->nullable()->after('notes');
                $table->json('wishlist_product_ids')->nullable()->after('saved_addresses');
                $table->json('recently_viewed_product_ids')->nullable()->after('wishlist_product_ids');
                $table->json('notification_preferences')->nullable()->after('recently_viewed_product_ids');
                $table->string('membership_tier_id', 60)->nullable()->after('loyalty_points');
                $table->timestamp('membership_expires_at')->nullable()->after('membership_tier_id');
                $table->integer('lifetime_points_earned')->default(0)->after('membership_expires_at');
                $table->timestamp('loyalty_last_used_at')->nullable()->after('lifetime_points_earned');
                $table->string('store_id_ref', 60)->nullable()->after('loyalty_last_used_at');
                $table->boolean('is_affiliate')->default(false)->after('referred_by_customer_id');
                $table->boolean('is_registered')->default(false)->after('is_affiliate');
                $table->integer('external_orders_count')->default(0)->after('is_registered');
                $table->decimal('external_total_spent', 14, 2)->default(0)->after('external_orders_count');
                $table->string('external_last_order_date', 40)->nullable()->after('external_total_spent');
                $table->text('external_notes')->nullable()->after('external_last_order_date');
                $table->string('import_batch_id', 80)->nullable()->after('external_notes');
            });
        }

        if (! Schema::hasColumn('customer_notes', 'frontend_id')) {
            Schema::table('customer_notes', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('store_id', 60)->nullable()->after('frontend_id');
                $table->string('customer_code', 40)->nullable()->after('customer_id');
                $table->string('customer_name', 140)->nullable()->after('customer_code');
                $table->string('phone', 30)->nullable()->index()->after('customer_name');
                $table->text('customer_details')->nullable()->after('phone');
                $table->string('title', 180)->nullable()->after('customer_details');
                $table->string('note_type', 40)->default('Internal')->after('title');
                $table->string('priority', 30)->default('Normal')->after('note_type');
                $table->string('source', 60)->default('Admin')->after('priority');
                $table->string('status', 30)->default('Open')->index()->after('source');
                $table->string('note_date', 40)->nullable()->after('status');
                $table->string('follow_up_date', 40)->nullable()->after('note_date');
                $table->string('follow_up_staff', 120)->nullable()->after('follow_up_date');
                $table->string('assigned_to', 120)->nullable()->after('follow_up_staff');
                $table->timestamp('resolved_at')->nullable()->after('assigned_to');
                $table->string('resolved_by', 120)->nullable()->after('resolved_at');
                $table->string('invoice_id', 80)->nullable()->after('resolved_by');
                $table->json('tags')->nullable()->after('invoice_id');
                $table->json('internal_comments')->nullable()->after('is_pinned');
                $table->string('created_by', 120)->nullable()->after('internal_comments');
            });
        }

        if (! Schema::hasColumn('customer_segments', 'frontend_id')) {
            Schema::table('customer_segments', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('store_id', 60)->nullable()->after('frontend_id');
                $table->string('segment_type', 30)->default('Dynamic')->after('description');
                $table->string('color', 40)->nullable()->after('segment_type');
                $table->string('icon', 60)->nullable()->after('color');
                $table->string('status', 30)->default('Active')->after('icon');
                $table->json('manual_member_phones')->nullable()->after('status');
                $table->string('logic', 10)->default('AND')->after('manual_member_phones');
                $table->string('match_mode', 10)->default('ALL')->after('logic');
                $table->json('conditions')->nullable()->after('match_mode');
                $table->json('condition_groups')->nullable()->after('conditions');
                $table->boolean('include_imported_external')->default(false)->after('condition_groups');
                $table->boolean('is_preset')->default(false)->after('include_imported_external');
                $table->string('created_by', 120)->nullable()->after('is_active');
            });
        }

        if (! Schema::hasColumn('coupons', 'scope')) {
            Schema::table('coupons', function (Blueprint $table): void {
                $table->text('description')->nullable()->after('title');
                $table->boolean('free_delivery')->default(false)->after('max_discount_amount');
                $table->string('scope', 40)->default('all')->after('free_delivery');
                $table->json('applicable_product_ids')->nullable()->after('scope');
                $table->json('applicable_categories')->nullable()->after('applicable_product_ids');
                $table->json('allowed_customer_phones')->nullable()->after('applicable_categories');
                $table->json('allowed_membership_tiers')->nullable()->after('allowed_customer_phones');
                $table->json('customer_group_ids')->nullable()->after('allowed_membership_tiers');
                $table->json('allowed_segment_ids')->nullable()->after('customer_group_ids');
                $table->decimal('max_order_amount', 12, 2)->nullable()->after('min_order_value');
                $table->integer('per_customer_limit')->nullable()->after('usage_limit');
                $table->timestamp('scheduled_at')->nullable()->after('expires_at');
                $table->boolean('is_draft')->default(false)->after('scheduled_at');
                $table->json('usage_history')->nullable()->after('status');
            });
        }

        if (! Schema::hasColumn('referral_records', 'order_id')) {
            Schema::table('referral_records', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->unsignedBigInteger('order_id')->nullable()->index()->after('referred_customer_id');
                $table->string('referrer_name', 140)->nullable()->after('order_id');
                $table->string('referrer_phone', 30)->nullable()->index()->after('referrer_name');
                $table->string('referred_customer_name', 140)->nullable()->after('referrer_phone');
                $table->string('referred_customer_phone', 30)->nullable()->after('referred_customer_name');
                $table->decimal('order_amount', 12, 2)->default(0)->after('referral_code');
                $table->decimal('commission_amount', 12, 2)->default(0)->after('order_amount');
                $table->text('rejection_reason')->nullable()->after('status');
                $table->timestamp('delivered_at')->nullable()->after('credited_at');
                $table->timestamp('rewarded_at')->nullable()->after('delivered_at');
                $table->timestamp('paid_at')->nullable()->after('rewarded_at');
            });
        }

        if (! Schema::hasColumn('newsletter_subscribers', 'frontend_id')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('store_id', 60)->nullable()->after('frontend_id');
                $table->string('slug', 160)->nullable()->after('source');
            });
        }

        if (! Schema::hasTable('customer_groups')) {
            Schema::create('customer_groups', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('store_id', 60)->nullable();
                $table->string('name', 120);
                $table->text('description')->nullable();
                $table->decimal('discount_percent', 6, 2)->default(0);
                $table->string('color', 40)->nullable();
                $table->string('icon', 60)->nullable();
                $table->string('status', 30)->default('Active');
                $table->string('created_by', 120)->nullable();
                $table->json('member_phones')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('customer_imports')) {
            Schema::create('customer_imports', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('import_code', 60)->nullable();
                $table->string('import_type', 60)->default('New & Update');
                $table->string('file_name');
                $table->string('file_type', 20)->default('csv');
                $table->string('imported_by', 120)->nullable();
                $table->timestamp('imported_at')->nullable();
                $table->string('conflict_mode', 40)->default('update_existing');
                $table->integer('total_rows')->default(0);
                $table->integer('created_count')->default(0);
                $table->integer('updated_count')->default(0);
                $table->integer('skipped_count')->default(0);
                $table->integer('failed_count')->default(0);
                $table->string('status', 40)->default('Completed');
                $table->json('errors')->nullable();
                $table->json('imported_customer_codes')->nullable();
                $table->json('column_mapping')->nullable();
                $table->text('summary_note')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('customer_risk_logs')) {
            Schema::create('customer_risk_logs', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_phone', 30)->index();
                $table->string('customer_name', 140);
                $table->string('previous_level', 30)->nullable();
                $table->string('new_level', 30)->nullable();
                $table->string('action', 60);
                $table->text('reason')->nullable();
                $table->string('reviewed_by', 120)->nullable();
                $table->timestamp('reviewed_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('discount_references')) {
            Schema::create('discount_references', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->string('store_id', 60)->nullable();
                $table->string('title', 160);
                $table->string('reference_code', 80)->index();
                $table->string('reference_name', 140);
                $table->string('discount_type', 30)->default('percentage');
                $table->decimal('discount_value', 10, 2)->default(0);
                $table->string('valid_from', 30)->nullable();
                $table->string('valid_to', 30)->nullable();
                $table->text('note')->nullable();
                $table->string('status', 30)->default('Active');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('flash_sales')) {
            Schema::create('flash_sales', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('title', 180);
                $table->decimal('discount_percent', 6, 2)->default(0);
                $table->string('start_time', 60);
                $table->string('end_time', 60);
                $table->string('applicable_category', 100)->default('All');
                $table->string('status', 30)->default('Upcoming')->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('gift_cards')) {
            Schema::create('gift_cards', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('code', 60)->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 30)->index();
                $table->decimal('balance', 12, 2)->default(0);
                $table->decimal('original_amount', 12, 2)->default(0);
                $table->string('issued_date', 30);
                $table->string('expiry_date', 30);
                $table->string('status', 30)->default('Active')->index();
                $table->json('redemption_history')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('affiliate_partners')) {
            Schema::create('affiliate_partners', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('name', 140);
                $table->string('phone', 30)->unique();
                $table->string('affiliate_code', 40)->unique();
                $table->decimal('commission_rate', 6, 2)->default(8);
                $table->integer('referred_orders_count')->default(0);
                $table->decimal('total_sales_generated', 14, 2)->default(0);
                $table->decimal('earnings_balance', 14, 2)->default(0);
                $table->decimal('paid_earnings', 14, 2)->default(0);
                $table->string('status', 30)->default('Active')->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('affiliate_commissions')) {
            Schema::create('affiliate_commissions', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->foreignId('affiliate_partner_id')->nullable()->constrained('affiliate_partners')->nullOnDelete();
                $table->string('affiliate_code', 40)->index();
                $table->string('affiliate_customer_id', 80)->nullable();
                $table->string('affiliate_name', 140);
                $table->string('affiliate_phone', 30)->index();
                $table->unsignedBigInteger('order_id')->nullable()->index();
                $table->string('order_number', 60)->nullable();
                $table->decimal('order_amount', 12, 2)->default(0);
                $table->decimal('commission_amount', 12, 2)->default(0);
                $table->string('status', 30)->default('Pending')->index(); // Pending | Approved | Paid | Cancelled
                $table->timestamp('approved_at')->nullable();
                $table->timestamp('paid_at')->nullable();
                $table->text('cancellation_reason')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('affiliate_payouts')) {
            Schema::create('affiliate_payouts', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->foreignId('affiliate_partner_id')->nullable()->constrained('affiliate_partners')->nullOnDelete();
                $table->string('affiliate_phone', 30)->index();
                $table->string('affiliate_name', 140);
                $table->decimal('amount', 14, 2)->default(0);
                $table->string('method', 40)->default('bKash');
                $table->string('reference_id', 120);
                $table->json('commission_ids')->nullable();
                $table->timestamp('paid_at')->nullable();
                $table->string('paid_by', 120)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('referral_referrers')) {
            Schema::create('referral_referrers', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('referrer_name', 140);
                $table->string('referrer_phone', 30)->unique();
                $table->string('referral_code', 40)->unique();
                $table->string('referral_link', 255);
                $table->integer('total_clicks')->default(0);
                $table->integer('successful_referrals')->default(0);
                $table->integer('pending_referrals')->default(0);
                $table->integer('rejected_referrals')->default(0);
                $table->decimal('total_discount_earned', 12, 2)->default(0);
                $table->decimal('total_discount_used', 12, 2)->default(0);
                $table->decimal('available_discount', 12, 2)->default(0);
                $table->string('status', 30)->default('Active');
                $table->integer('usage_limit')->nullable();
                $table->string('expiry_date', 30)->nullable();
                $table->decimal('reward_percent', 5, 2)->default(5);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('referral_referrers');
        Schema::dropIfExists('affiliate_payouts');
        Schema::dropIfExists('affiliate_commissions');
        Schema::dropIfExists('affiliate_partners');
        Schema::dropIfExists('gift_cards');
        Schema::dropIfExists('flash_sales');
        Schema::dropIfExists('discount_references');
        Schema::dropIfExists('customer_risk_logs');
        Schema::dropIfExists('customer_imports');
        Schema::dropIfExists('customer_groups');

        if (Schema::hasColumn('newsletter_subscribers', 'frontend_id')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table): void {
                $table->dropColumn(['frontend_id', 'store_id', 'slug']);
            });
        }

        if (Schema::hasColumn('referral_records', 'order_id')) {
            Schema::table('referral_records', function (Blueprint $table): void {
                $table->dropColumn([
                    'frontend_id', 'order_id', 'referrer_name', 'referrer_phone',
                    'referred_customer_name', 'referred_customer_phone', 'order_amount',
                    'commission_amount', 'rejection_reason', 'delivered_at', 'rewarded_at', 'paid_at',
                ]);
            });
        }

        if (Schema::hasColumn('coupons', 'scope')) {
            Schema::table('coupons', function (Blueprint $table): void {
                $table->dropColumn([
                    'description', 'free_delivery', 'scope', 'applicable_product_ids',
                    'applicable_categories', 'allowed_customer_phones', 'allowed_membership_tiers',
                    'customer_group_ids', 'allowed_segment_ids', 'max_order_amount',
                    'per_customer_limit', 'scheduled_at', 'is_draft', 'usage_history',
                ]);
            });
        }

        if (Schema::hasColumn('customer_segments', 'frontend_id')) {
            Schema::table('customer_segments', function (Blueprint $table): void {
                $table->dropColumn([
                    'frontend_id', 'store_id', 'segment_type', 'color', 'icon', 'status',
                    'manual_member_phones', 'logic', 'match_mode', 'conditions',
                    'condition_groups', 'include_imported_external', 'is_preset', 'created_by',
                ]);
            });
        }

        if (Schema::hasColumn('customer_notes', 'frontend_id')) {
            Schema::table('customer_notes', function (Blueprint $table): void {
                $table->dropColumn([
                    'frontend_id', 'store_id', 'customer_code', 'customer_name', 'phone',
                    'customer_details', 'title', 'note_type', 'priority', 'source', 'status',
                    'note_date', 'follow_up_date', 'follow_up_staff', 'assigned_to',
                    'resolved_at', 'resolved_by', 'invoice_id', 'tags', 'internal_comments', 'created_by',
                ]);
            });
        }

        if (Schema::hasColumn('customers', 'is_affiliate')) {
            Schema::table('customers', function (Blueprint $table): void {
                $table->dropColumn([
                    'alt_phone', 'avatar_url', 'city', 'postal_code', 'customer_type',
                    'preferred_category', 'returned_count', 'fraud_risk_score', 'risk_score',
                    'risk_reviewed_by', 'risk_reviewed_at', 'risk_review_note', 'tags', 'group_ids',
                    'status', 'status_overridden', 'source', 'archived_at', 'archived_by',
                    'registered_at', 'last_order_date', 'last_login_at', 'last_activity_at',
                    'birthday', 'wedding_anniversary', 'notes', 'saved_addresses',
                    'wishlist_product_ids', 'recently_viewed_product_ids', 'notification_preferences',
                    'membership_tier_id', 'membership_expires_at', 'lifetime_points_earned',
                    'loyalty_last_used_at', 'store_id_ref', 'is_affiliate', 'is_registered',
                    'external_orders_count', 'external_total_spent', 'external_last_order_date',
                    'external_notes', 'import_batch_id',
                ]);
            });
        }
    }
};
