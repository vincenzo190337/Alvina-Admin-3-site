<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('parlour_services')) {
            Schema::table('parlour_services', function (Blueprint $table): void {
                if (! Schema::hasColumn('parlour_services', 'service_code')) {
                    $table->string('service_code', 60)->nullable()->index()->after('slug');
                }
                if (! Schema::hasColumn('parlour_services', 'required_equipment')) {
                    $table->json('required_equipment')->nullable()->after('eligible_staff_ids');
                }
                if (! Schema::hasColumn('parlour_services', 'required_consumables')) {
                    $table->json('required_consumables')->nullable()->after('required_equipment');
                }
                if (! Schema::hasColumn('parlour_services', 'online_booking_enabled')) {
                    $table->boolean('online_booking_enabled')->default(true)->after('booking_mode');
                }
                if (! Schema::hasColumn('parlour_services', 'publication_status')) {
                    $table->string('publication_status', 30)->default('Published')->index()->after('status');
                }
                if (! Schema::hasColumn('parlour_services', 'deleted_at')) {
                    $table->softDeletes();
                }
            });
        }

        if (Schema::hasTable('parlour_packages')) {
            Schema::table('parlour_packages', function (Blueprint $table): void {
                if (! Schema::hasColumn('parlour_packages', 'package_code')) {
                    $table->string('package_code', 60)->nullable()->index()->after('slug');
                }
                if (! Schema::hasColumn('parlour_packages', 'total_sessions')) {
                    $table->unsignedInteger('total_sessions')->default(1)->after('total_duration_minutes');
                }
                if (! Schema::hasColumn('parlour_packages', 'validity_days')) {
                    $table->unsignedInteger('validity_days')->default(90)->after('total_sessions');
                }
                if (! Schema::hasColumn('parlour_packages', 'terms')) {
                    $table->text('terms')->nullable()->after('description_bn');
                }
                if (! Schema::hasColumn('parlour_packages', 'sold_count')) {
                    $table->unsignedInteger('sold_count')->default(0)->after('is_active');
                }
                if (! Schema::hasColumn('parlour_packages', 'deleted_at')) {
                    $table->softDeletes();
                }
            });
        }

        if (Schema::hasTable('parlour_artists')) {
            Schema::table('parlour_artists', function (Blueprint $table): void {
                if (! Schema::hasColumn('parlour_artists', 'employee_id')) {
                    $table->string('employee_id', 60)->nullable()->index()->after('staff_member_id');
                }
                if (! Schema::hasColumn('parlour_artists', 'joining_date')) {
                    $table->date('joining_date')->nullable()->after('email');
                }
                if (! Schema::hasColumn('parlour_artists', 'experience_label')) {
                    $table->string('experience_label', 80)->nullable()->after('experience_years');
                }
                if (! Schema::hasColumn('parlour_artists', 'commission_type')) {
                    $table->string('commission_type', 20)->default('percent')->after('commission_percent');
                }
                if (! Schema::hasColumn('parlour_artists', 'break_windows')) {
                    $table->json('break_windows')->nullable()->after('working_hours');
                }
                if (! Schema::hasColumn('parlour_artists', 'room_chair_default')) {
                    $table->string('room_chair_default', 80)->nullable()->after('branch_name');
                }
                if (! Schema::hasColumn('parlour_artists', 'deleted_at')) {
                    $table->softDeletes();
                }
            });
        }

        if (Schema::hasTable('parlour_before_after_gallery')) {
            Schema::table('parlour_before_after_gallery', function (Blueprint $table): void {
                if (! Schema::hasColumn('parlour_before_after_gallery', 'customer_consent_signed')) {
                    $table->boolean('customer_consent_signed')->default(false)->after('is_published');
                }
                if (! Schema::hasColumn('parlour_before_after_gallery', 'consent_reference')) {
                    $table->string('consent_reference', 120)->nullable()->after('customer_consent_signed');
                }
                if (! Schema::hasColumn('parlour_before_after_gallery', 'artist_name')) {
                    $table->string('artist_name', 140)->nullable()->after('service_ref_id');
                }
                if (! Schema::hasColumn('parlour_before_after_gallery', 'visibility')) {
                    $table->string('visibility', 30)->default('Public')->index()->after('consent_reference');
                }
            });
        }

        if (Schema::hasTable('beauty_bookings')) {
            Schema::table('beauty_bookings', function (Blueprint $table): void {
                if (! Schema::hasColumn('beauty_bookings', 'checked_in_at')) {
                    $table->timestamp('checked_in_at')->nullable()->after('end_time');
                }
                if (! Schema::hasColumn('beauty_bookings', 'started_at')) {
                    $table->timestamp('started_at')->nullable()->after('checked_in_at');
                }
                if (! Schema::hasColumn('beauty_bookings', 'completed_at')) {
                    $table->timestamp('completed_at')->nullable()->after('started_at');
                }
                if (! Schema::hasColumn('beauty_bookings', 'cancelled_by')) {
                    $table->string('cancelled_by', 140)->nullable()->after('cancelled_at');
                }
                if (! Schema::hasColumn('beauty_bookings', 'rescheduled_from_id')) {
                    $table->unsignedBigInteger('rescheduled_from_id')->nullable()->after('rescheduled_count');
                }
                if (! Schema::hasColumn('beauty_bookings', 'reschedule_history')) {
                    $table->json('reschedule_history')->nullable()->after('rescheduled_from_id');
                }
                if (! Schema::hasColumn('beauty_bookings', 'invoice_id')) {
                    $table->unsignedBigInteger('invoice_id')->nullable()->index()->after('refund_status');
                }
                if (! Schema::hasColumn('beauty_bookings', 'customer_package_id')) {
                    $table->unsignedBigInteger('customer_package_id')->nullable()->index()->after('parlour_package_id');
                }
                if (! Schema::hasColumn('beauty_bookings', 'deleted_at')) {
                    $table->softDeletes();
                }
            });
        }

        if (Schema::hasTable('products')) {
            Schema::table('products', function (Blueprint $table): void {
                if (! Schema::hasColumn('products', 'batch_number')) {
                    $table->string('batch_number', 80)->nullable()->index()->after('barcode');
                }
                if (! Schema::hasColumn('products', 'expiry_date')) {
                    $table->date('expiry_date')->nullable()->index()->after('batch_number');
                }
                if (! Schema::hasColumn('products', 'parlour_consumable')) {
                    $table->boolean('parlour_consumable')->default(false)->index()->after('division');
                }
                if (! Schema::hasColumn('products', 'unit_label')) {
                    $table->string('unit_label', 40)->default('pcs')->after('stock_qty');
                }
            });
        }

        if (! Schema::hasTable('parlour_service_combos')) {
            Schema::create('parlour_service_combos', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('combo_name');
                $table->string('combo_name_bn')->nullable();
                $table->json('included_service_ids')->nullable();
                $table->unsignedInteger('total_duration_minutes')->default(60);
                $table->decimal('individual_total_price', 12, 2)->default(0);
                $table->decimal('combo_price', 12, 2)->default(0);
                $table->decimal('discount_amount', 12, 2)->default(0);
                $table->date('valid_from')->nullable();
                $table->date('valid_until')->nullable();
                $table->string('status', 30)->default('Active')->index();
                $table->boolean('is_active')->default(true);
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('parlour_service_consumables')) {
            Schema::create('parlour_service_consumables', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('parlour_service_id')->constrained('parlour_services')->cascadeOnDelete();
                $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
                $table->decimal('qty_per_service', 10, 3)->default(1);
                $table->string('unit', 40)->default('pcs');
                $table->boolean('auto_deduct')->default(true);
                $table->timestamps();
                $table->unique(['parlour_service_id', 'product_id'], 'srv_prod_consumable_unique');
            });
        }

        if (! Schema::hasTable('parlour_rooms_chairs')) {
            Schema::create('parlour_rooms_chairs', function (Blueprint $table): void {
                $table->id();
                $table->unsignedBigInteger('branch_id')->nullable()->index();
                $table->string('code', 40)->unique();
                $table->string('name', 120);
                $table->string('kind', 30)->default('Chair'); // Room | Chair | Suite | Wash Station
                $table->string('floor_zone', 80)->nullable();
                $table->string('status', 30)->default('Available')->index(); // Available | Occupied | Cleaning | Maintenance
                $table->unsignedBigInteger('assigned_artist_id')->nullable();
                $table->text('notes')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_walkin_queues')) {
            Schema::create('beauty_walkin_queues', function (Blueprint $table): void {
                $table->id();
                $table->string('queue_number', 30)->index();
                $table->unsignedBigInteger('branch_id')->nullable()->index();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40);
                $table->foreignId('parlour_service_id')->nullable()->constrained('parlour_services')->nullOnDelete();
                $table->string('service_name', 180)->nullable();
                $table->foreignId('parlour_artist_id')->nullable()->constrained('parlour_artists')->nullOnDelete();
                $table->string('artist_name', 140)->nullable();
                $table->unsignedBigInteger('room_chair_id')->nullable();
                $table->string('status', 30)->default('Waiting')->index(); // Waiting | In Service | Completed | Cancelled
                $table->timestamp('waiting_started_at')->nullable();
                $table->timestamp('started_at')->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->unsignedBigInteger('booking_id')->nullable()->index();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_waiting_lists')) {
            Schema::create('beauty_waiting_lists', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('contact_number', 40);
                $table->foreignId('parlour_service_id')->nullable()->constrained('parlour_services')->nullOnDelete();
                $table->string('requested_service', 180);
                $table->foreignId('preferred_artist_id')->nullable()->constrained('parlour_artists')->nullOnDelete();
                $table->string('preferred_artist_name', 140)->nullable();
                $table->date('preferred_date')->index();
                $table->string('preferred_time', 30)->nullable();
                $table->string('waiting_status', 30)->default('Waiting')->index(); // Waiting | Notified | Converted | Cancelled
                $table->unsignedBigInteger('converted_booking_id')->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_consultations')) {
            Schema::create('beauty_consultations', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40)->index();
                $table->foreignId('parlour_artist_id')->nullable()->constrained('parlour_artists')->nullOnDelete();
                $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
                $table->string('skin_type', 80)->nullable();
                $table->string('hair_type', 80)->nullable();
                $table->text('allergies')->nullable();
                $table->string('patch_test_result', 80)->nullable();
                $table->text('contraindications')->nullable();
                $table->text('formula_notes')->nullable();
                $table->text('private_notes')->nullable();
                $table->boolean('consent_signed')->default(false);
                $table->date('consultation_date')->nullable();
                $table->string('created_by', 140)->nullable();
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_complaints')) {
            Schema::create('beauty_complaints', function (Blueprint $table): void {
                $table->id();
                $table->string('ticket_no', 40)->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40)->nullable();
                $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
                $table->string('category', 80)->default('Service Quality');
                $table->string('severity', 30)->default('Medium'); // Low | Medium | High | Critical
                $table->string('subject', 200);
                $table->text('description');
                $table->string('assigned_to', 140)->nullable();
                $table->text('resolution_notes')->nullable();
                $table->string('status', 30)->default('Open')->index(); // Open | In Review | Resolved | Closed
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_followups')) {
            Schema::create('beauty_followups', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40);
                $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
                $table->date('due_date')->index();
                $table->string('channel', 40)->default('Phone'); // Phone | WhatsApp | SMS | Email
                $table->text('notes')->nullable();
                $table->string('assigned_to', 140)->nullable();
                $table->string('status', 30)->default('Pending')->index(); // Pending | Completed | Cancelled
                $table->timestamp('completed_at')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_customer_packages')) {
            Schema::create('beauty_customer_packages', function (Blueprint $table): void {
                $table->id();
                $table->string('record_code', 50)->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40)->index();
                $table->foreignId('parlour_package_id')->nullable()->constrained('parlour_packages')->nullOnDelete();
                $table->string('package_name', 180);
                $table->unsignedInteger('total_sessions')->default(1);
                $table->unsignedInteger('used_sessions')->default(0);
                $table->unsignedInteger('remaining_sessions')->default(1);
                $table->decimal('purchase_price', 12, 2)->default(0);
                $table->date('purchased_at');
                $table->date('expires_at')->nullable()->index();
                $table->string('deduct_policy', 40)->default('on_complete'); // on_complete | manual | on_checkin
                $table->string('status', 30)->default('Active')->index(); // Active | Completed | Expired | Cancelled
                $table->unsignedBigInteger('invoice_id')->nullable();
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_package_usages')) {
            Schema::create('beauty_package_usages', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('customer_package_id')->constrained('beauty_customer_packages')->cascadeOnDelete();
                $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
                $table->unsignedInteger('sessions_deducted')->default(1);
                $table->string('actor_name', 140)->nullable();
                $table->text('notes')->nullable();
                $table->timestamp('used_at');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_memberships')) {
            Schema::create('beauty_memberships', function (Blueprint $table): void {
                $table->id();
                $table->string('membership_code', 50)->unique();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40)->index();
                $table->string('tier_name', 80); // Silver | Gold | Platinum | Bridal VIP
                $table->decimal('fee', 12, 2)->default(0);
                $table->decimal('discount_percent', 5, 2)->default(0);
                $table->json('benefits')->nullable();
                $table->date('start_date');
                $table->date('end_date')->nullable()->index();
                $table->string('status', 30)->default('Active')->index(); // Active | Expired | Suspended | Cancelled
                $table->unsignedBigInteger('invoice_id')->nullable();
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_invoices')) {
            Schema::create('beauty_invoices', function (Blueprint $table): void {
                $table->id();
                $table->string('invoice_no', 50)->unique();
                $table->string('invoice_type', 40)->default('Service'); // Appointment | Walk-in | Service | Add-on | Product | Combined | Package | Membership | Gift Card
                $table->unsignedBigInteger('branch_id')->nullable()->index();
                $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->string('customer_name', 140);
                $table->string('customer_phone', 40)->nullable()->index();
                $table->foreignId('cashier_session_id')->nullable()->constrained('cashier_sessions')->nullOnDelete();
                $table->decimal('subtotal', 12, 2)->default(0);
                $table->decimal('discount_amount', 12, 2)->default(0);
                $table->decimal('tax_amount', 12, 2)->default(0);
                $table->decimal('total_amount', 12, 2)->default(0);
                $table->decimal('paid_amount', 12, 2)->default(0);
                $table->decimal('due_amount', 12, 2)->default(0);
                $table->decimal('refunded_amount', 12, 2)->default(0);
                $table->string('coupon_code', 60)->nullable();
                $table->string('gift_card_code', 60)->nullable();
                $table->string('payment_status', 30)->default('Unpaid')->index(); // Unpaid | Partial | Paid | Refunded
                $table->string('status', 30)->default('Issued')->index(); // Issued | Void | Refunded
                $table->string('idempotency_key', 100)->nullable()->unique();
                $table->text('notes')->nullable();
                $table->string('created_by', 140)->nullable();
                $table->timestamp('issued_at')->nullable();
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_invoice_items')) {
            Schema::create('beauty_invoice_items', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('beauty_invoice_id')->constrained('beauty_invoices')->cascadeOnDelete();
                $table->string('item_type', 40)->default('Service'); // Service | Add-on | Product | Package | Membership | Gift Card
                $table->unsignedBigInteger('reference_id')->nullable();
                $table->string('title', 200);
                $table->foreignId('parlour_artist_id')->nullable()->constrained('parlour_artists')->nullOnDelete();
                $table->decimal('quantity', 10, 2)->default(1);
                $table->decimal('unit_price', 12, 2)->default(0);
                $table->decimal('discount_amount', 12, 2)->default(0);
                $table->decimal('line_total', 12, 2)->default(0);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_payments')) {
            Schema::create('beauty_payments', function (Blueprint $table): void {
                $table->id();
                $table->string('payment_no', 50)->unique();
                $table->foreignId('beauty_invoice_id')->constrained('beauty_invoices')->cascadeOnDelete();
                $table->foreignId('beauty_booking_id')->nullable()->constrained('beauty_bookings')->nullOnDelete();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->foreignId('cashier_session_id')->nullable()->constrained('cashier_sessions')->nullOnDelete();
                $table->string('direction', 20)->default('Payment'); // Payment | Refund
                $table->string('method', 40)->default('Cash'); // Cash | bKash | Nagad | Rocket | Bank Transfer | Card | Gift Card
                $table->decimal('amount', 12, 2)->default(0);
                $table->string('transaction_ref', 120)->nullable();
                $table->string('sender_account', 80)->nullable();
                $table->unsignedBigInteger('bank_mfs_account_id')->nullable();
                $table->unsignedBigInteger('financial_transaction_id')->nullable();
                $table->string('idempotency_key', 100)->nullable()->unique();
                $table->text('notes')->nullable();
                $table->string('received_by', 140)->nullable();
                $table->timestamp('paid_at');
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_equipment')) {
            Schema::create('beauty_equipment', function (Blueprint $table): void {
                $table->id();
                $table->string('equipment_code', 50)->unique();
                $table->string('name', 160);
                $table->string('category', 80)->default('Styling Tool');
                $table->string('brand_model', 140)->nullable();
                $table->string('serial_number', 100)->nullable();
                $table->unsignedBigInteger('room_chair_id')->nullable();
                $table->date('purchase_date')->nullable();
                $table->date('warranty_expiry')->nullable();
                $table->date('next_service_date')->nullable()->index();
                $table->string('condition_status', 30)->default('Operational')->index(); // Operational | Needs Maintenance | Under Repair | Retired
                $table->text('notes')->nullable();
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_cleaning_schedules')) {
            Schema::create('beauty_cleaning_schedules', function (Blueprint $table): void {
                $table->id();
                $table->string('title', 160);
                $table->string('frequency', 30)->default('Daily'); // Daily | Weekly | Monthly
                $table->string('target_area', 80)->default('Room'); // Room | Chair | Equipment | Lobby | Washroom
                $table->unsignedBigInteger('room_chair_id')->nullable();
                $table->string('assigned_staff', 140)->nullable();
                $table->text('checklist_items')->nullable();
                $table->date('next_due_date')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_cleaning_tasks')) {
            Schema::create('beauty_cleaning_tasks', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('schedule_id')->nullable()->constrained('beauty_cleaning_schedules')->nullOnDelete();
                $table->string('task_title', 180);
                $table->string('area_name', 120);
                $table->date('task_date')->index();
                $table->string('assigned_to', 140)->nullable();
                $table->string('status', 30)->default('Pending')->index(); // Pending | In Progress | Completed | Verified
                $table->string('verified_by', 140)->nullable();
                $table->timestamp('completed_at')->nullable();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_sterilization_records')) {
            Schema::create('beauty_sterilization_records', function (Blueprint $table): void {
                $table->id();
                $table->string('batch_code', 50)->index();
                $table->foreignId('equipment_id')->nullable()->constrained('beauty_equipment')->nullOnDelete();
                $table->string('tools_summary', 240);
                $table->string('method', 80)->default('UV Cabinet & Autoclave');
                $table->unsignedInteger('duration_minutes')->default(30);
                $table->string('chemical_used', 120)->nullable();
                $table->string('performed_by', 140);
                $table->string('verified_by', 140)->nullable();
                $table->string('status', 30)->default('Completed');
                $table->timestamp('sterilized_at');
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_maintenance_records')) {
            Schema::create('beauty_maintenance_records', function (Blueprint $table): void {
                $table->id();
                $table->string('record_no', 50)->unique();
                $table->foreignId('equipment_id')->nullable()->constrained('beauty_equipment')->nullOnDelete();
                $table->string('record_type', 30)->default('Maintenance'); // Maintenance | Repair
                $table->string('issue_or_service', 200);
                $table->string('vendor_or_technician', 140)->nullable();
                $table->decimal('cost', 12, 2)->default(0);
                $table->date('scheduled_date')->nullable();
                $table->date('completed_date')->nullable();
                $table->string('status', 30)->default('Scheduled')->index(); // Scheduled | In Progress | Completed
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_safety_incidents')) {
            Schema::create('beauty_safety_incidents', function (Blueprint $table): void {
                $table->id();
                $table->string('incident_no', 50)->unique();
                $table->dateTime('incident_at');
                $table->string('category', 80)->default('Product Sensitivity'); // Product Sensitivity | Minor Burn | Slip/Fall | Hygiene Breach | Equipment Fault
                $table->string('severity', 30)->default('Low')->index(); // Low | Medium | High | Critical
                $table->string('affected_person', 140)->nullable();
                $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
                $table->foreignId('parlour_artist_id')->nullable()->constrained('parlour_artists')->nullOnDelete();
                $table->text('description');
                $table->text('immediate_action')->nullable();
                $table->text('preventive_action')->nullable();
                $table->string('reported_by', 140);
                $table->string('status', 30)->default('Open')->index(); // Open | Investigating | Resolved
                $table->softDeletes();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('beauty_inspections')) {
            Schema::create('beauty_inspections', function (Blueprint $table): void {
                $table->id();
                $table->string('audit_code', 50)->unique();
                $table->date('inspection_date')->index();
                $table->string('inspector_name', 140);
                $table->string('scope', 120)->default('Full Hygiene & Safety');
                $table->unsignedTinyInteger('score_percent')->default(100);
                $table->json('checklist_results')->nullable();
                $table->text('findings')->nullable();
                $table->text('corrective_actions')->nullable();
                $table->date('next_audit_date')->nullable();
                $table->string('status', 30)->default('Passed')->index(); // Passed | Needs Action | Failed
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('beauty_inspections');
        Schema::dropIfExists('beauty_safety_incidents');
        Schema::dropIfExists('beauty_maintenance_records');
        Schema::dropIfExists('beauty_sterilization_records');
        Schema::dropIfExists('beauty_cleaning_tasks');
        Schema::dropIfExists('beauty_cleaning_schedules');
        Schema::dropIfExists('beauty_equipment');
        Schema::dropIfExists('beauty_payments');
        Schema::dropIfExists('beauty_invoice_items');
        Schema::dropIfExists('beauty_invoices');
        Schema::dropIfExists('beauty_memberships');
        Schema::dropIfExists('beauty_package_usages');
        Schema::dropIfExists('beauty_customer_packages');
        Schema::dropIfExists('beauty_followups');
        Schema::dropIfExists('beauty_complaints');
        Schema::dropIfExists('beauty_consultations');
        Schema::dropIfExists('beauty_waiting_lists');
        Schema::dropIfExists('beauty_walkin_queues');
        Schema::dropIfExists('parlour_rooms_chairs');
        Schema::dropIfExists('parlour_service_consumables');
        Schema::dropIfExists('parlour_service_combos');
    }
};
