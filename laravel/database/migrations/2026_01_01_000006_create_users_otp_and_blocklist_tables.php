<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('phone', 30)->nullable();
            $table->string('role', 60)->default('Admin'); // Founder | Super Admin | Admin | Manager | Staff
            $table->json('granted_permissions')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('two_factor_enabled')->default(false);
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->timestamp('last_login_at')->nullable();
            $table->string('last_login_ip', 64)->nullable();
            $table->rememberToken();
            $table->timestamps();
        });

        Schema::create('password_reset_tokens', function (Blueprint $table): void {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('customer_password_reset_tokens', function (Blueprint $table): void {
            $table->string('phone', 30)->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table): void {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });

        Schema::create('cache', function (Blueprint $table): void {
            $table->string('key')->primary();
            $table->mediumText('value');
            $table->integer('expiration');
        });

        Schema::create('cache_locks', function (Blueprint $table): void {
            $table->string('key')->primary();
            $table->string('owner');
            $table->integer('expiration');
        });

        Schema::create('jobs', function (Blueprint $table): void {
            $table->id();
            $table->string('queue')->index();
            $table->longText('payload');
            $table->unsignedTinyInteger('attempts');
            $table->unsignedInteger('reserved_at')->nullable();
            $table->unsignedInteger('available_at');
            $table->unsignedInteger('created_at');
        });

        Schema::create('job_batches', function (Blueprint $table): void {
            $table->string('id')->primary();
            $table->string('name');
            $table->integer('total_jobs');
            $table->integer('pending_jobs');
            $table->integer('failed_jobs');
            $table->longText('failed_job_ids');
            $table->mediumText('options')->nullable();
            $table->integer('cancelled_at')->nullable();
            $table->integer('created_at');
            $table->integer('finished_at')->nullable();
        });

        Schema::create('failed_jobs', function (Blueprint $table): void {
            $table->id();
            $table->string('uuid')->unique();
            $table->text('connection');
            $table->text('queue');
            $table->longText('payload');
            $table->longText('exception');
            $table->timestamp('failed_at')->useCurrent();
        });

        Schema::create('personal_access_tokens', function (Blueprint $table): void {
            $table->id();
            $table->morphs('tokenable');
            $table->string('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::create('otp_records', function (Blueprint $table): void {
            $table->id();
            $table->string('phone', 30)->index();
            $table->string('purpose', 40)->default('register'); // register | login | reset | verify
            $table->string('otp_hash');
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->unsignedTinyInteger('max_attempts')->default(5);
            $table->timestamp('resend_available_at');
            $table->timestamp('expires_at');
            $table->timestamp('verified_at')->nullable();
            $table->string('ip_address', 64)->nullable();
            $table->timestamps();
        });

        Schema::create('block_lists', function (Blueprint $table): void {
            $table->id();
            $table->string('type', 30)->index(); // phone | email | ip | customer
            $table->string('value')->index();
            $table->text('reason')->nullable();
            $table->string('blocked_by')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
        });

        Schema::table('customers', function (Blueprint $table): void {
            $table->string('password_hash')->nullable()->after('email');
            $table->timestamp('phone_verified_at')->nullable()->after('password_hash');
            $table->integer('loyalty_points')->default(0)->after('total_spent');
            $table->string('referral_code', 30)->nullable()->unique()->after('loyalty_points');
            $table->foreignId('referred_by_customer_id')->nullable()->after('referral_code')->constrained('customers')->nullOnDelete();
            $table->rememberToken();
        });

        Schema::table('products', function (Blueprint $table): void {
            $table->string('slug')->nullable()->unique()->after('name');
            $table->string('brand', 100)->nullable()->after('category');
            $table->string('barcode', 80)->nullable()->index()->after('sku');
            $table->text('short_description')->nullable()->after('brand');
            $table->longText('description')->nullable()->after('short_description');
            $table->json('images')->nullable()->after('attributes');
            $table->text('ingredients')->nullable()->after('images');
            $table->string('skin_type', 120)->nullable()->after('ingredients');
            $table->string('routine_step', 80)->nullable()->after('skin_type');
            $table->boolean('show_on_website')->default(true)->after('status');
            $table->boolean('is_featured')->default(false)->after('show_on_website');
        });

        Schema::table('orders', function (Blueprint $table): void {
            $table->string('channel_type', 40)->default('Website')->after('source'); // Website | Showroom | Landing | Manual
            $table->string('delivery_zone', 40)->default('Inside Dhaka')->after('shipping_address'); // Inside Dhaka | Sub-Dhaka | Outside Dhaka
            $table->string('district', 80)->nullable()->after('delivery_zone');
            $table->string('area', 100)->nullable()->after('district');
            $table->string('coupon_code', 60)->nullable()->after('discount');
            $table->decimal('due_amount', 12, 2)->default(0)->after('total_amount');
            $table->boolean('is_exchange')->default(false)->after('status');
            $table->foreignId('exchange_parent_order_id')->nullable()->after('is_exchange')->constrained('orders')->nullOnDelete();
            $table->string('exchange_status', 40)->nullable()->after('exchange_parent_order_id');
            $table->unsignedBigInteger('landing_page_id')->nullable()->after('notes');
            $table->string('ab_variant', 5)->nullable()->after('landing_page_id');
            $table->string('utm_source')->nullable()->after('ab_variant');
            $table->string('utm_campaign')->nullable()->after('utm_source');
            $table->boolean('verified_payment')->default(false)->after('payment_status');
            $table->string('gateway_reference', 120)->nullable()->after('trx_id');
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('exchange_parent_order_id');
            $table->dropColumn([
                'channel_type', 'delivery_zone', 'district', 'area', 'coupon_code', 'due_amount',
                'is_exchange', 'exchange_status', 'landing_page_id', 'ab_variant', 'utm_source',
                'utm_campaign', 'verified_payment', 'gateway_reference',
            ]);
        });
        Schema::table('products', function (Blueprint $table): void {
            $table->dropColumn([
                'slug', 'brand', 'barcode', 'short_description', 'description', 'images',
                'ingredients', 'skin_type', 'routine_step', 'show_on_website', 'is_featured',
            ]);
        });
        Schema::table('customers', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('referred_by_customer_id');
            $table->dropRememberToken();
            $table->dropColumn(['password_hash', 'phone_verified_at', 'loyalty_points', 'referral_code']);
        });
        Schema::dropIfExists('block_lists');
        Schema::dropIfExists('otp_records');
        Schema::dropIfExists('personal_access_tokens');
        Schema::dropIfExists('failed_jobs');
        Schema::dropIfExists('job_batches');
        Schema::dropIfExists('jobs');
        Schema::dropIfExists('cache_locks');
        Schema::dropIfExists('cache');
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('customer_password_reset_tokens');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
