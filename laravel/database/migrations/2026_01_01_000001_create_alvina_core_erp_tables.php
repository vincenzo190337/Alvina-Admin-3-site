<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->string('type', 50)->default('Showroom');
            $table->string('phone', 40)->nullable();
            $table->text('address')->nullable();
            $table->string('currency', 10)->default('BDT');
            $table->boolean('is_default')->default(false);
            $table->json('brand_colors')->nullable();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->string('sku', 80)->unique();
            $table->string('name');
            $table->string('division', 40)->default('Dress'); // Dress | Skincare
            $table->string('category', 100);
            $table->decimal('cost_price', 12, 2)->default(0);
            $table->decimal('selling_price', 12, 2);
            $table->decimal('discount_price', 12, 2)->nullable();
            $table->integer('stock_qty')->default(0);
            $table->integer('low_stock_threshold')->default(15);
            $table->json('sizes')->nullable();
            $table->json('attributes')->nullable();
            $table->string('status', 30)->default('Active');
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('customers', function (Blueprint $table): void {
            $table->id();
            $table->string('customer_code', 40)->unique();
            $table->string('name');
            $table->string('phone', 30)->unique();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->string('district', 80)->nullable();
            $table->string('area', 100)->nullable();
            $table->string('segment', 50)->default('Regular');
            $table->string('risk_level', 30)->default('Low');
            $table->boolean('is_blacklisted')->default(false);
            $table->integer('total_orders')->default(0);
            $table->integer('delivered_count')->default(0);
            $table->integer('cancelled_count')->default(0);
            $table->decimal('total_spent', 14, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table): void {
            $table->id();
            $table->string('order_number', 50)->unique();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name');
            $table->string('customer_phone', 30)->index();
            $table->text('shipping_address');
            $table->string('division', 40)->default('Dress');
            $table->string('source', 40)->default('Website'); // Website | Manual | POS | Preorder
            $table->string('status', 40)->default('Pending')->index();
            $table->string('payment_method', 50)->default('COD');
            $table->string('payment_status', 40)->default('Pending');
            $table->string('trx_id', 100)->nullable();
            $table->decimal('subtotal', 12, 2)->default(0);
            $table->decimal('discount', 12, 2)->default(0);
            $table->decimal('delivery_fee', 10, 2)->default(80);
            $table->decimal('advance_paid', 12, 2)->default(0);
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->string('courier_name', 60)->nullable();
            $table->string('tracking_code', 100)->nullable()->index();
            $table->text('notes')->nullable();
            $table->string('created_by')->nullable();
            $table->softDeletes();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name');
            $table->string('sku', 80)->nullable();
            $table->string('size', 30)->nullable();
            $table->integer('quantity')->default(1);
            $table->decimal('unit_price', 12, 2);
            $table->decimal('line_total', 12, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('products');
        Schema::dropIfExists('stores');
    }
};
