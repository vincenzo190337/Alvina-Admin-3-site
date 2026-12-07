<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('couriers')) {
            Schema::table('couriers', function (Blueprint $table): void {
                if (! Schema::hasColumn('couriers', 'courier_type')) {
                    $table->string('courier_type', 60)->default('Third-Party Courier')->after('name');
                }
                if (! Schema::hasColumn('couriers', 'contact')) {
                    $table->string('contact', 80)->nullable()->after('courier_type');
                }
                if (! Schema::hasColumn('couriers', 'service_coverage')) {
                    $table->string('service_coverage', 160)->nullable()->after('contact');
                }
                if (! Schema::hasColumn('couriers', 'cod_available')) {
                    $table->boolean('cod_available')->default(true)->after('service_coverage');
                }
                if (! Schema::hasColumn('couriers', 'return_charge')) {
                    $table->decimal('return_charge', 10, 2)->default(0)->after('outside_dhaka_fee');
                }
                if (! Schema::hasColumn('couriers', 'pickup_address')) {
                    $table->text('pickup_address')->nullable()->after('return_charge');
                }
                if (! Schema::hasColumn('couriers', 'pickup_contact')) {
                    $table->string('pickup_contact', 120)->nullable()->after('pickup_address');
                }
                if (! Schema::hasColumn('couriers', 'pickup_phone')) {
                    $table->string('pickup_phone', 40)->nullable()->after('pickup_contact');
                }
                if (! Schema::hasColumn('couriers', 'service_areas')) {
                    $table->json('service_areas')->nullable()->after('pickup_phone');
                }
                if (! Schema::hasColumn('couriers', 'webhook_url')) {
                    $table->string('webhook_url', 255)->nullable()->after('service_areas');
                }
                if (! Schema::hasColumn('couriers', 'connection_status')) {
                    $table->string('connection_status', 40)->default('Disconnected')->after('webhook_url');
                }
                if (! Schema::hasColumn('couriers', 'last_sync_at')) {
                    $table->timestamp('last_sync_at')->nullable()->after('connection_status');
                }
            });
        }

        if (Schema::hasTable('shipments')) {
            Schema::table('shipments', function (Blueprint $table): void {
                if (! Schema::hasColumn('shipments', 'order_number')) {
                    $table->string('order_number', 60)->nullable()->after('order_id')->index();
                }
                if (! Schema::hasColumn('shipments', 'courier_name')) {
                    $table->string('courier_name', 120)->nullable()->after('courier_code');
                }
                if (! Schema::hasColumn('shipments', 'district')) {
                    $table->string('district', 80)->nullable()->after('recipient_address');
                }
                if (! Schema::hasColumn('shipments', 'area')) {
                    $table->string('area', 120)->nullable()->after('district');
                }
                if (! Schema::hasColumn('shipments', 'parcel_weight_kg')) {
                    $table->decimal('parcel_weight_kg', 8, 2)->default(0.50)->after('area');
                }
                if (! Schema::hasColumn('shipments', 'shipment_date')) {
                    $table->date('shipment_date')->nullable()->after('courier_status');
                }
                if (! Schema::hasColumn('shipments', 'pickup_date')) {
                    $table->date('pickup_date')->nullable()->after('shipment_date');
                }
                if (! Schema::hasColumn('shipments', 'last_tracking_update')) {
                    $table->timestamp('last_tracking_update')->nullable()->after('delivered_at');
                }
                if (! Schema::hasColumn('shipments', 'last_sync_timestamp')) {
                    $table->timestamp('last_sync_timestamp')->nullable()->after('last_tracking_update');
                }
                if (! Schema::hasColumn('shipments', 'linked_exchange_id')) {
                    $table->unsignedBigInteger('linked_exchange_id')->nullable()->after('pickup_request_id')->index();
                }
                if (! Schema::hasColumn('shipments', 'exchange_leg')) {
                    $table->string('exchange_leg', 30)->nullable()->after('linked_exchange_id');
                }
                if (! Schema::hasColumn('shipments', 'exchange_delivery_locked')) {
                    $table->boolean('exchange_delivery_locked')->default(false)->after('exchange_leg');
                }
                if (! Schema::hasColumn('shipments', 'booked_by')) {
                    $table->string('booked_by', 120)->nullable()->after('exchange_delivery_locked');
                }
                if (! Schema::hasColumn('shipments', 'courier_remarks')) {
                    $table->text('courier_remarks')->nullable()->after('booked_by');
                }
                if (! Schema::hasColumn('shipments', 'sync_error_details')) {
                    $table->text('sync_error_details')->nullable()->after('courier_remarks');
                }
            });
        }

        if (Schema::hasTable('courier_pickup_requests')) {
            Schema::table('courier_pickup_requests', function (Blueprint $table): void {
                if (! Schema::hasColumn('courier_pickup_requests', 'courier_name')) {
                    $table->string('courier_name', 120)->nullable()->after('courier_code');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'pickup_mode')) {
                    $table->string('pickup_mode', 20)->default('Manual')->after('courier_name');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'pickup_location')) {
                    $table->string('pickup_location', 160)->nullable()->after('pickup_mode');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'pickup_address')) {
                    $table->text('pickup_address')->nullable()->after('pickup_location');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'pickup_contact')) {
                    $table->string('pickup_contact', 120)->nullable()->after('pickup_address');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'pickup_phone')) {
                    $table->string('pickup_phone', 40)->nullable()->after('pickup_contact');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'shipment_ids')) {
                    $table->json('shipment_ids')->nullable()->after('pickup_phone');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'failure_reason')) {
                    $table->text('failure_reason')->nullable()->after('notes');
                }
                if (! Schema::hasColumn('courier_pickup_requests', 'created_by')) {
                    $table->string('created_by', 120)->nullable()->after('failure_reason');
                }
            });
        }

        if (Schema::hasTable('courier_returns')) {
            Schema::table('courier_returns', function (Blueprint $table): void {
                if (! Schema::hasColumn('courier_returns', 'order_number')) {
                    $table->string('order_number', 60)->nullable()->after('order_id');
                }
                if (! Schema::hasColumn('courier_returns', 'courier_name')) {
                    $table->string('courier_name', 120)->nullable()->after('courier_code');
                }
                if (! Schema::hasColumn('courier_returns', 'original_consignment_id')) {
                    $table->string('original_consignment_id', 100)->nullable()->after('courier_name');
                }
                if (! Schema::hasColumn('courier_returns', 'return_consignment_id')) {
                    $table->string('return_consignment_id', 100)->nullable()->after('original_consignment_id');
                }
                if (! Schema::hasColumn('courier_returns', 'customer_name')) {
                    $table->string('customer_name', 120)->nullable()->after('return_consignment_id');
                }
                if (! Schema::hasColumn('courier_returns', 'customer_phone')) {
                    $table->string('customer_phone', 30)->nullable()->after('customer_name');
                }
                if (! Schema::hasColumn('courier_returns', 'return_date')) {
                    $table->date('return_date')->nullable()->after('status');
                }
                if (! Schema::hasColumn('courier_returns', 'assigned_receiving_staff')) {
                    $table->string('assigned_receiving_staff', 120)->nullable()->after('return_date');
                }
                if (! Schema::hasColumn('courier_returns', 'linked_exchange_id')) {
                    $table->unsignedBigInteger('linked_exchange_id')->nullable()->after('received_by');
                }
                if (! Schema::hasColumn('courier_returns', 'history')) {
                    $table->json('history')->nullable()->after('linked_exchange_id');
                }
            });
        }

        if (Schema::hasTable('courier_api_logs')) {
            Schema::table('courier_api_logs', function (Blueprint $table): void {
                if (! Schema::hasColumn('courier_api_logs', 'operation')) {
                    $table->string('operation', 40)->nullable()->after('courier_code');
                }
                if (! Schema::hasColumn('courier_api_logs', 'order_id')) {
                    $table->unsignedBigInteger('order_id')->nullable()->after('operation')->index();
                }
                if (! Schema::hasColumn('courier_api_logs', 'order_number')) {
                    $table->string('order_number', 60)->nullable()->after('order_id');
                }
                if (! Schema::hasColumn('courier_api_logs', 'idempotency_key')) {
                    $table->string('idempotency_key', 120)->nullable()->after('order_number');
                }
                if (! Schema::hasColumn('courier_api_logs', 'retry_count')) {
                    $table->unsignedSmallInteger('retry_count')->default(0)->after('idempotency_key');
                }
                if (! Schema::hasColumn('courier_api_logs', 'error_message')) {
                    $table->text('error_message')->nullable()->after('duration_ms');
                }
            });
        }

        if (Schema::hasTable('cod_settlements')) {
            Schema::table('cod_settlements', function (Blueprint $table): void {
                if (! Schema::hasColumn('cod_settlements', 'courier_name')) {
                    $table->string('courier_name', 120)->nullable()->after('courier_code');
                }
                if (! Schema::hasColumn('cod_settlements', 'consignment_count')) {
                    $table->unsignedInteger('consignment_count')->default(0)->after('courier_name');
                }
                if (! Schema::hasColumn('cod_settlements', 'return_charges')) {
                    $table->decimal('return_charges', 12, 2)->default(0)->after('courier_charges');
                }
                if (! Schema::hasColumn('cod_settlements', 'other_adjustments')) {
                    $table->decimal('other_adjustments', 12, 2)->default(0)->after('return_charges');
                }
                if (! Schema::hasColumn('cod_settlements', 'pending_cod')) {
                    $table->decimal('pending_cod', 14, 2)->default(0)->after('received_amount');
                }
                if (! Schema::hasColumn('cod_settlements', 'difference')) {
                    $table->decimal('difference', 14, 2)->default(0)->after('pending_cod');
                }
                if (! Schema::hasColumn('cod_settlements', 'payment_channel')) {
                    $table->string('payment_channel', 40)->nullable()->after('reference_no');
                }
                if (! Schema::hasColumn('cod_settlements', 'order_ids')) {
                    $table->json('order_ids')->nullable()->after('payment_channel');
                }
                if (! Schema::hasColumn('cod_settlements', 'reconciliation_status')) {
                    $table->string('reconciliation_status', 40)->nullable()->after('status');
                }
                if (! Schema::hasColumn('cod_settlements', 'recorded_by')) {
                    $table->string('recorded_by', 120)->nullable()->after('notes');
                }
                if (! Schema::hasColumn('cod_settlements', 'audit_history')) {
                    $table->json('audit_history')->nullable()->after('recorded_by');
                }
            });
        }
    }

    public function down(): void
    {
        // Non-destructive columns for backwards safety
    }
};
