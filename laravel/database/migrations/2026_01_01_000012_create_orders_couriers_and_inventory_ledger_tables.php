<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('order_status_histories', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('from_status', 40)->nullable();
            $table->string('to_status', 40);
            $table->string('changed_by', 120)->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('courier_zones', function (Blueprint $table): void {
            $table->id();
            $table->string('courier_code', 40)->index();
            $table->string('zone_type', 40); // Inside Dhaka | Sub-Dhaka | Outside Dhaka
            $table->string('district', 80);
            $table->string('thana_area', 120)->nullable();
            $table->decimal('base_fee', 10, 2)->default(80);
            $table->decimal('cod_pct', 5, 2)->default(1.0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('courier_pickup_requests', function (Blueprint $table): void {
            $table->id();
            $table->string('request_code', 60)->unique();
            $table->string('courier_code', 40)->index();
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->unsignedInteger('parcel_count')->default(0);
            $table->date('pickup_date');
            $table->string('status', 40)->default('Requested'); // Requested | Assigned | Picked Up | Cancelled
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('courier_returns', function (Blueprint $table): void {
            $table->id();
            $table->string('return_code', 60)->unique();
            $table->foreignId('shipment_id')->nullable()->constrained('shipments')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('courier_code', 40)->index();
            $table->string('return_type', 40)->default('RTS'); // RTS | RTO | Partial Return
            $table->string('reason')->nullable();
            $table->string('status', 40)->default('Pending Return'); // Pending Return | Received | Inspected
            $table->string('received_by')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamps();
        });

        Schema::create('product_variants', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('sku', 80)->unique();
            $table->string('barcode', 80)->nullable()->index();
            $table->string('size', 40)->nullable();
            $table->string('color', 60)->nullable();
            $table->decimal('price_override', 10, 2)->nullable();
            $table->integer('stock_qty')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('stock_movements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->string('type', 40); // Stock In | Order Sale | Cancel Restore | Purchase Return | Adjustment | Transfer
            $table->integer('quantity_delta');
            $table->integer('balance_after');
            $table->string('reference_type', 60)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('actor_name', 120)->nullable();
            $table->string('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('purchase_returns', function (Blueprint $table): void {
            $table->id();
            $table->string('return_no', 60)->unique();
            $table->foreignId('purchase_id')->constrained('purchases')->cascadeOnDelete();
            $table->foreignId('supplier_id')->nullable()->constrained('suppliers')->nullOnDelete();
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->string('reason')->nullable();
            $table->string('status', 30)->default('Completed');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_returns');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('product_variants');
        Schema::dropIfExists('courier_returns');
        Schema::dropIfExists('courier_pickup_requests');
        Schema::dropIfExists('courier_zones');
        Schema::dropIfExists('order_status_histories');
    }
};
