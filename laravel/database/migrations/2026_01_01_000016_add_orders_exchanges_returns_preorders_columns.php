<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasColumn('orders', 'meta')) {
            Schema::table('orders', function (Blueprint $table): void {
                $table->string('invoice_no', 60)->nullable()->index()->after('order_number');
                $table->string('delivery_method', 40)->default('Courier')->after('area');
                $table->string('courier_service', 100)->nullable()->after('courier_name');
                $table->string('courier_consignment_id', 100)->nullable()->after('tracking_code');
                $table->string('courier_status', 50)->nullable()->after('courier_consignment_id');
                $table->timestamp('courier_sent_at')->nullable()->after('courier_status');
                $table->string('deleted_by', 120)->nullable()->after('created_by');
                $table->json('meta')->nullable()->after('notes');
            });
        }

        if (! Schema::hasColumn('order_items', 'cost_price')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->decimal('cost_price', 12, 2)->default(0)->after('unit_price');
                $table->string('image_url', 500)->nullable()->after('size');
                $table->string('stitching', 30)->nullable()->after('image_url');
            });
        }

        if (! Schema::hasColumn('order_exchanges', 'returned_items')) {
            Schema::table('order_exchanges', function (Blueprint $table): void {
                $table->foreignId('store_id')->nullable()->after('exchange_code')->constrained('stores')->nullOnDelete();
                $table->unsignedSmallInteger('exchange_count_number')->default(1)->after('replacement_order_id');
                $table->unsignedBigInteger('previous_exchange_id')->nullable()->after('exchange_count_number');
                $table->string('exchange_type', 30)->default('size')->after('previous_exchange_id');
                $table->string('two_way_status', 60)->default('Requested')->after('status');
                $table->boolean('delivery_status_locked')->default(true)->after('two_way_status');
                $table->boolean('received_accepted')->default(false)->after('delivery_status_locked');
                $table->decimal('delivery_fee', 10, 2)->default(0)->after('price_difference');
                $table->string('delivery_fee_payer', 20)->default('customer')->after('delivery_fee');
                $table->string('delivery_man_id', 60)->nullable()->after('delivery_fee_payer');
                $table->string('delivery_man_name', 120)->nullable()->after('delivery_man_id');
                $table->json('returned_items')->nullable()->after('reason');
                $table->json('replacement_items')->nullable()->after('returned_items');
                $table->json('receiving_check')->nullable()->after('replacement_items');
                $table->json('consignments')->nullable()->after('receiving_check');
                $table->string('accepted_by', 120)->nullable()->after('replacement_shipped_at');
                $table->timestamp('accepted_at')->nullable()->after('accepted_by');
                $table->string('received_by', 120)->nullable()->after('original_received_at');
                $table->string('completed_by', 120)->nullable()->after('received_by');
                $table->timestamp('completed_at')->nullable()->after('completed_by');
                $table->string('inspection_result', 60)->nullable()->after('completed_at');
            });
        }

        if (! Schema::hasTable('preorders')) {
            Schema::create('preorders', function (Blueprint $table): void {
                $table->id();
                $table->string('preorder_code', 60)->nullable()->unique();
                $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer', 160);
                $table->string('phone', 30)->index();
                $table->string('category', 80)->nullable();
                $table->string('product_name', 200);
                $table->string('design', 160)->nullable();
                $table->string('size', 40)->default('38');
                $table->date('booking_date')->nullable();
                $table->date('expected_date');
                $table->decimal('advance_paid', 12, 2)->default(0);
                $table->decimal('total_price', 12, 2)->default(0);
                $table->decimal('due_amount', 12, 2)->default(0);
                $table->string('status', 40)->default('Awaiting Stock')->index();
                $table->string('type', 60)->default('Showroom Preorder');
                $table->string('source', 40)->default('Showroom');
                $table->string('dress_fabric', 100)->nullable();
                $table->text('customer_address')->nullable();
                $table->string('created_by', 120)->nullable();
                $table->unsignedBigInteger('converted_order_id')->nullable();
                $table->text('note')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('return_inventory_history')) {
            Schema::create('return_inventory_history', function (Blueprint $table): void {
                $table->id();
                $table->string('history_ref_id', 80)->unique();
                $table->foreignId('return_refund_id')->nullable()->constrained('return_refunds')->nullOnDelete();
                $table->string('return_ref_id', 60)->index();
                $table->unsignedBigInteger('order_id')->nullable()->index();
                $table->string('order_number', 60)->nullable()->index();
                $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
                $table->string('product_name', 200);
                $table->string('product_code', 80)->nullable();
                $table->string('category', 100)->nullable();
                $table->string('inventory_type', 60)->default('Dress Inventory');
                $table->unsignedInteger('return_quantity')->default(1);
                $table->integer('stock_before')->default(0);
                $table->integer('stock_added')->default(0);
                $table->integer('stock_after')->default(0);
                $table->integer('damaged_added')->default(0);
                $table->integer('quarantine_added')->default(0);
                $table->string('product_condition', 40)->default('Restock');
                $table->string('accepted_by', 120)->nullable();
                $table->timestamp('accepted_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasColumn('abandoned_carts', 'meta')) {
            Schema::table('abandoned_carts', function (Blueprint $table): void {
                $table->json('meta')->nullable()->after('items');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('abandoned_carts', 'meta')) {
            Schema::table('abandoned_carts', function (Blueprint $table): void {
                $table->dropColumn('meta');
            });
        }
        Schema::dropIfExists('return_inventory_history');
        Schema::dropIfExists('preorders');

        if (Schema::hasColumn('order_exchanges', 'returned_items')) {
            Schema::table('order_exchanges', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('store_id');
                $table->dropColumn([
                    'exchange_count_number', 'previous_exchange_id', 'exchange_type', 'two_way_status',
                    'delivery_status_locked', 'received_accepted', 'delivery_fee', 'delivery_fee_payer',
                    'delivery_man_id', 'delivery_man_name', 'returned_items', 'replacement_items',
                    'receiving_check', 'consignments', 'accepted_by', 'accepted_at', 'received_by',
                    'completed_by', 'completed_at', 'inspection_result',
                ]);
            });
        }

        if (Schema::hasColumn('order_items', 'cost_price')) {
            Schema::table('order_items', function (Blueprint $table): void {
                $table->dropColumn(['cost_price', 'image_url', 'stitching']);
            });
        }

        if (Schema::hasColumn('orders', 'meta')) {
            Schema::table('orders', function (Blueprint $table): void {
                $table->dropColumn([
                    'invoice_no', 'delivery_method', 'courier_service', 'courier_consignment_id',
                    'courier_status', 'courier_sent_at', 'deleted_by', 'meta',
                ]);
            });
        }
    }
};
