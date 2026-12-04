<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('couriers', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique(); // steadfast | pathao | redx | ecourier | sundarban | carrybee | paperfly
            $table->string('name');
            $table->boolean('is_active')->default(false);
            $table->boolean('is_default')->default(false);
            $table->decimal('inside_dhaka_fee', 10, 2)->default(80);
            $table->decimal('sub_dhaka_fee', 10, 2)->default(100);
            $table->decimal('outside_dhaka_fee', 10, 2)->default(150);
            $table->json('config_meta')->nullable();
            $table->timestamps();
        });

        Schema::create('shipments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('courier_code', 40)->index();
            $table->string('tracking_code', 100)->nullable()->index();
            $table->string('consignment_id', 100)->nullable()->index();
            $table->string('recipient_name');
            $table->string('recipient_phone', 30);
            $table->text('recipient_address');
            $table->decimal('cod_amount', 12, 2)->default(0);
            $table->decimal('delivery_charge', 10, 2)->default(0);
            $table->string('courier_status', 60)->default('Booked')->index();
            $table->boolean('webhook_verified')->default(false);
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->json('raw_response')->nullable();
            $table->timestamps();
        });

        Schema::create('cod_settlements', function (Blueprint $table): void {
            $table->id();
            $table->string('settlement_no', 60)->unique();
            $table->string('courier_code', 40)->index();
            $table->date('period_start')->nullable();
            $table->date('period_end')->nullable();
            $table->decimal('total_cod_collected', 14, 2)->default(0);
            $table->decimal('courier_charges', 12, 2)->default(0);
            $table->decimal('net_payable', 14, 2)->default(0);
            $table->decimal('received_amount', 14, 2)->default(0);
            $table->string('status', 30)->default('Pending'); // Pending | Reconciled | Disputed
            $table->string('reference_no', 100)->nullable();
            $table->timestamp('settled_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('courier_claims', function (Blueprint $table): void {
            $table->id();
            $table->string('claim_no', 60)->unique();
            $table->string('courier_code', 40)->index();
            $table->foreignId('shipment_id')->nullable()->constrained('shipments')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('claim_type', 40); // Damaged | Lost | COD Short | Late Return
            $table->decimal('claimed_amount', 12, 2)->default(0);
            $table->decimal('approved_amount', 12, 2)->default(0);
            $table->string('status', 30)->default('Open'); // Open | Under Review | Approved | Rejected | Settled
            $table->json('evidence_urls')->nullable();
            $table->text('notes')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('courier_api_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('courier_code', 40)->index();
            $table->string('endpoint');
            $table->string('method', 16)->default('POST');
            $table->json('request_payload')->nullable();
            $table->integer('response_status')->nullable();
            $table->json('response_body')->nullable();
            $table->string('status', 30)->default('Success');
            $table->unsignedInteger('duration_ms')->default(0);
            $table->timestamps();
        });

        Schema::create('courier_fraud_checks', function (Blueprint $table): void {
            $table->id();
            $table->string('phone', 30)->index();
            $table->string('provider', 40)->default('bd_courier');
            $table->integer('total_parcels')->default(0);
            $table->integer('delivered_parcels')->default(0);
            $table->integer('cancelled_parcels')->default(0);
            $table->decimal('success_ratio_pct', 5, 2)->default(0);
            $table->json('courier_breakdown')->nullable();
            $table->string('status', 40)->default('Verified');
            $table->timestamp('checked_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courier_fraud_checks');
        Schema::dropIfExists('courier_api_logs');
        Schema::dropIfExists('courier_claims');
        Schema::dropIfExists('cod_settlements');
        Schema::dropIfExists('shipments');
        Schema::dropIfExists('couriers');
    }
};
