<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (! Schema::hasTable('parlour_branches')) {
            Schema::create('parlour_branches', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('name_en');
                $table->string('name_bn')->nullable();
                $table->string('code', 40)->nullable();
                $table->string('address_en', 500)->nullable();
                $table->string('address_bn', 500)->nullable();
                $table->string('area_en', 160)->nullable();
                $table->string('area_bn', 160)->nullable();
                $table->string('city', 100)->nullable();
                $table->string('phone', 40)->nullable();
                $table->string('whatsapp', 40)->nullable();
                $table->string('map_url', 600)->nullable();
                $table->text('description_en')->nullable();
                $table->text('description_bn')->nullable();
                $table->json('images')->nullable();
                $table->json('available_service_ids')->nullable();
                $table->json('assigned_staff_ids')->nullable();
                $table->unsignedInteger('max_concurrent_bookings')->default(2);
                $table->json('opening_hours')->nullable();
                $table->json('holidays')->nullable();
                $table->json('special_hours')->nullable();
                $table->json('blocked_slots')->nullable();
                $table->json('payment_settings')->nullable();
                $table->unsignedInteger('reschedule_min_notice_hours')->default(12);
                $table->unsignedInteger('cancel_min_notice_hours')->default(12);
                $table->decimal('cancellation_fee_percent', 5, 2)->default(0);
                $table->unsignedInteger('deposit_refundable_before_hours')->default(12);
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('parlour_categories')) {
            Schema::create('parlour_categories', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('slug')->index();
                $table->string('name_en');
                $table->string('name_bn')->nullable();
                $table->text('description_en')->nullable();
                $table->text('description_bn')->nullable();
                $table->text('image')->nullable();
                $table->string('icon_name', 80)->nullable();
                $table->boolean('is_featured')->default(false);
                $table->string('seo_title')->nullable();
                $table->text('seo_description')->nullable();
                $table->boolean('is_active')->default(true);
                $table->integer('sort_order')->default(0);
                $table->json('subcategories')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('parlour_addons')) {
            Schema::create('parlour_addons', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('name_en');
                $table->string('name_bn')->nullable();
                $table->text('description_en')->nullable();
                $table->text('description_bn')->nullable();
                $table->decimal('price', 10, 2)->default(0);
                $table->unsignedInteger('duration_minutes')->default(15);
                $table->json('compatible_category_ids')->nullable();
                $table->json('compatible_service_ids')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('parlour_services') && ! Schema::hasColumn('parlour_services', 'frontend_id')) {
            Schema::table('parlour_services', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('category_id', 80)->nullable()->after('category_name');
                $table->string('category_slug', 120)->nullable()->after('category_id');
                $table->string('subcategory_id', 80)->nullable()->after('category_slug');
                $table->string('subcategory_name_en', 160)->nullable()->after('subcategory_id');
                $table->string('subcategory_name_bn', 160)->nullable()->after('subcategory_name_en');
                $table->string('video_url', 500)->nullable()->after('images');
                $table->json('benefits_en')->nullable()->after('full_desc_bn');
                $table->json('benefits_bn')->nullable()->after('benefits_en');
                $table->json('procedure_en')->nullable()->after('benefits_bn');
                $table->json('procedure_bn')->nullable()->after('procedure_en');
                $table->text('prep_instructions_en')->nullable()->after('procedure_bn');
                $table->text('prep_instructions_bn')->nullable()->after('prep_instructions_en');
                $table->text('aftercare_en')->nullable()->after('prep_instructions_bn');
                $table->text('aftercare_bn')->nullable()->after('aftercare_en');
                $table->text('suitable_for_en')->nullable()->after('aftercare_bn');
                $table->text('suitable_for_bn')->nullable()->after('suitable_for_en');
                $table->text('important_notes_en')->nullable()->after('suitable_for_bn');
                $table->text('important_notes_bn')->nullable()->after('important_notes_en');
                $table->string('pricing_mode', 30)->default('fixed')->after('buffer_minutes');
                $table->json('price_tiers')->nullable()->after('original_price');
                $table->json('addon_ids')->nullable()->after('price_tiers');
                $table->json('eligible_staff_ids')->nullable()->after('addon_ids');
                $table->json('branch_ids')->nullable()->after('eligible_staff_ids');
                $table->string('booking_mode', 20)->default('instant')->after('branch_ids');
                $table->string('advance_amount_type', 20)->default('fixed')->after('advance_required');
                $table->boolean('is_popular')->default(false)->after('advance_amount');
                $table->boolean('is_featured')->default(false)->after('is_popular');
                $table->boolean('is_new')->default(false)->after('is_featured');
                $table->boolean('is_offer')->default(false)->after('is_new');
                $table->string('offer_badge_en', 120)->nullable()->after('is_offer');
                $table->string('offer_badge_bn', 120)->nullable()->after('offer_badge_en');
                $table->string('status', 30)->default('Active')->after('is_bridal');
                $table->integer('sort_order')->default(0)->after('status');
                $table->decimal('rating', 4, 2)->default(5.00)->after('is_active');
                $table->unsignedInteger('review_count')->default(0)->after('rating');
                $table->unsignedInteger('booking_count')->default(0)->after('review_count');
                $table->json('related_service_ids')->nullable()->after('booking_count');
                $table->string('seo_title')->nullable()->after('related_service_ids');
                $table->text('seo_description')->nullable()->after('seo_title');
                $table->text('seo_image')->nullable()->after('seo_description');
            });
        }

        if (Schema::hasTable('parlour_packages') && ! Schema::hasColumn('parlour_packages', 'frontend_id')) {
            Schema::table('parlour_packages', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('tagline_en')->nullable()->after('name_bn');
                $table->string('tagline_bn')->nullable()->after('tagline_en');
                $table->text('description_en')->nullable()->after('tagline_bn');
                $table->text('description_bn')->nullable()->after('description_en');
                $table->text('image')->nullable()->after('description_bn');
                $table->json('compatible_addon_ids')->nullable()->after('service_ids');
                $table->unsignedInteger('total_duration_minutes')->default(60)->after('discount_price');
                $table->unsignedInteger('buffer_minutes')->default(15)->after('total_duration_minutes');
                $table->json('branch_ids')->nullable()->after('buffer_minutes');
                $table->string('booking_mode', 20)->default('instant')->after('branch_ids');
                $table->boolean('advance_payment_required')->default(false)->after('booking_mode');
                $table->decimal('advance_amount_value', 10, 2)->default(0)->after('advance_payment_required');
                $table->string('status', 30)->default('Active')->after('advance_amount_value');
                $table->string('start_date', 30)->nullable()->after('status');
                $table->string('end_date', 30)->nullable()->after('start_date');
                $table->boolean('is_featured')->default(false)->after('end_date');
                $table->boolean('is_bridal')->default(false)->after('is_featured');
            });
        }

        if (Schema::hasTable('parlour_artists') && ! Schema::hasColumn('parlour_artists', 'frontend_id')) {
            Schema::table('parlour_artists', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('designation_en', 160)->nullable()->after('name_bn');
                $table->string('designation_bn', 160)->nullable()->after('designation_en');
                $table->string('role_title', 160)->nullable()->after('designation_bn');
                $table->string('phone', 40)->nullable()->after('role_title');
                $table->string('email', 180)->nullable()->after('phone');
                $table->json('specializations_en')->nullable()->after('specialty');
                $table->json('specializations_bn')->nullable()->after('specializations_en');
                $table->json('skills_en')->nullable()->after('specializations_bn');
                $table->json('skills_bn')->nullable()->after('skills_en');
                $table->unsignedInteger('experience_years')->default(1)->after('skills_bn');
                $table->text('bio_bn')->nullable()->after('bio');
                $table->json('assigned_service_ids')->nullable()->after('bio_bn');
                $table->json('branch_ids')->nullable()->after('assigned_service_ids');
                $table->decimal('rating', 4, 2)->default(5.00)->after('branch_ids');
                $table->unsignedInteger('review_count')->default(0)->after('rating');
                $table->json('portfolio_images')->nullable()->after('review_count');
                $table->json('working_hours')->nullable()->after('working_days');
                $table->json('unavailable_dates')->nullable()->after('working_hours');
                $table->json('holidays')->nullable()->after('unavailable_dates');
                $table->string('availability_status', 30)->default('Available')->after('holidays');
                $table->decimal('commission_percent', 5, 2)->default(0)->after('availability_status');
                $table->boolean('is_booking_enabled')->default(true)->after('commission_percent');
            });
        }

        if (Schema::hasTable('parlour_before_after_gallery') && ! Schema::hasColumn('parlour_before_after_gallery', 'frontend_id')) {
            Schema::table('parlour_before_after_gallery', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('title_bn')->nullable()->after('title');
                $table->string('category', 60)->default('Services')->after('title_bn');
                $table->text('image')->nullable()->after('category');
                $table->string('service_ref_id', 80)->nullable()->after('parlour_service_id');
                $table->text('caption_en')->nullable()->after('notes');
                $table->text('caption_bn')->nullable()->after('caption_en');
                $table->integer('sort_order')->default(0)->after('is_published');
            });
        }

        if (Schema::hasTable('beauty_bookings') && ! Schema::hasColumn('beauty_bookings', 'frontend_id')) {
            Schema::table('beauty_bookings', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('booking_type', 20)->default('service')->after('booking_code');
                $table->string('service_location', 30)->default('in_parlour')->after('booking_type');
                $table->string('branch_id_ref', 80)->nullable()->index()->after('store_id');
                $table->string('branch_name_bn', 180)->nullable()->after('branch_name');
                $table->json('service_ids')->nullable()->after('service_name');
                $table->json('service_snapshots')->nullable()->after('service_ids');
                $table->string('package_id_ref', 80)->nullable()->after('parlour_package_id');
                $table->string('package_name_en', 200)->nullable()->after('package_id_ref');
                $table->string('package_name_bn', 200)->nullable()->after('package_name_en');
                $table->json('addon_ids')->nullable()->after('package_name_bn');
                $table->json('addon_snapshots')->nullable()->after('addon_ids');
                $table->string('staff_selection_type', 30)->default('any_available')->after('parlour_artist_id');
                $table->string('assigned_staff_id_ref', 80)->nullable()->after('staff_selection_type');
                $table->string('assigned_staff_name_bn', 160)->nullable()->after('specialist_name');
                $table->string('end_time', 20)->nullable()->after('time_slot');
                $table->unsignedInteger('total_duration_minutes')->default(60)->after('end_time');
                $table->unsignedInteger('buffer_minutes')->default(0)->after('total_duration_minutes');
                $table->decimal('subtotal', 12, 2)->default(0)->after('service_fee');
                $table->decimal('addon_total', 12, 2)->default(0)->after('subtotal');
                $table->decimal('advance_required_amount', 12, 2)->default(0)->after('advance_paid');
                $table->json('payment_records')->nullable()->after('payment_status');
                $table->string('booking_mode', 20)->default('instant')->after('source');
                $table->json('status_history')->nullable()->after('booking_mode');
                $table->string('customer_ref_id', 80)->nullable()->after('customer_id');
                $table->string('customer_email', 180)->nullable()->after('customer_phone');
                $table->text('special_notes')->nullable()->after('notes');
                $table->text('admin_note')->nullable()->after('special_notes');
                $table->text('staff_note')->nullable()->after('admin_note');
                $table->string('chair_or_room', 80)->nullable()->after('staff_note');
                $table->string('discount_reason', 255)->nullable()->after('discount_amount');
                $table->decimal('refund_amount', 12, 2)->default(0)->after('remaining_amount');
                $table->text('cancellation_reason')->nullable()->after('refund_amount');
                $table->timestamp('cancelled_at')->nullable()->after('cancellation_reason');
                $table->string('refund_status', 60)->nullable()->after('cancelled_at');
                $table->unsignedInteger('rescheduled_count')->default(0)->after('refund_status');
            });
        }

        if (Schema::hasTable('customer_reviews') && ! Schema::hasColumn('customer_reviews', 'frontend_id')) {
            Schema::table('customer_reviews', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('review_source', 40)->default('product')->index()->after('division');
                $table->string('beauty_service_ref_id', 80)->nullable()->after('parlour_service_id');
                $table->string('beauty_booking_id', 80)->nullable()->after('beauty_service_ref_id');
                $table->string('beauty_booking_number', 60)->nullable()->after('beauty_booking_id');
                $table->string('customer_phone', 40)->nullable()->after('customer_name');
                $table->string('title')->nullable()->after('rating');
                $table->text('reply')->nullable()->after('comment');
                $table->unsignedInteger('reported_count')->default(0)->after('status');
                $table->boolean('verified_purchase')->default(false)->after('reported_count');
                $table->json('photos')->nullable()->after('verified_purchase');
                $table->string('review_date', 40)->nullable()->after('photos');
            });
        }

        if (Schema::hasTable('staff_members') && ! Schema::hasColumn('staff_members', 'business_category')) {
            Schema::table('staff_members', function (Blueprint $table): void {
                $table->string('business_category', 40)->default('All')->after('work_location');
                $table->string('branch_id', 80)->nullable()->after('business_category');
                $table->string('date_of_birth', 30)->nullable()->after('branch_id');
                $table->string('gender', 30)->nullable()->after('date_of_birth');
                $table->string('nid_number', 60)->nullable()->after('gender');
                $table->text('present_address')->nullable()->after('nid_number');
                $table->text('permanent_address')->nullable()->after('present_address');
                $table->string('emergency_contact_name', 120)->nullable()->after('permanent_address');
                $table->string('emergency_contact_phone', 40)->nullable()->after('emergency_contact_name');
                $table->string('emergency_relation', 80)->nullable()->after('emergency_contact_phone');
                $table->text('profile_photo')->nullable()->after('emergency_relation');
                $table->text('internal_notes')->nullable()->after('profile_photo');
                $table->json('permissions_matrix')->nullable()->after('granted_permissions');
                $table->boolean('is_active_status')->default(true)->after('status');
                $table->text('deactivation_reason')->nullable()->after('is_active_status');
                $table->string('deactivated_by', 120)->nullable()->after('deactivation_reason');
                $table->timestamp('deactivated_at')->nullable()->after('deactivated_by');
                $table->string('activated_by', 120)->nullable()->after('deactivated_at');
                $table->timestamp('activated_at')->nullable()->after('activated_by');
                $table->timestamp('last_active_at')->nullable()->after('last_login_at');
                $table->timestamp('last_inactive_at')->nullable()->after('last_active_at');
                $table->decimal('allowances', 12, 2)->default(0)->after('salary_amount');
                $table->string('payment_method', 40)->default('bKash')->after('allowances');
                $table->string('payment_account_number', 80)->nullable()->after('payment_method');
                $table->string('shift_name', 80)->nullable()->after('payment_account_number');
                $table->string('shift_start_time', 20)->nullable()->after('shift_name');
                $table->string('shift_end_time', 20)->nullable()->after('shift_start_time');
                $table->string('invitation_status', 30)->default('Not Sent')->after('shift_end_time');
                $table->timestamp('invited_at')->nullable()->after('invitation_status');
                $table->boolean('is_draft')->default(false)->after('invited_at');
                $table->json('allowed_page_ids')->nullable()->after('is_draft');
                $table->boolean('is_verified')->default(true)->after('allowed_page_ids');
                $table->string('verification_code', 20)->nullable()->after('is_verified');
                $table->json('documents')->nullable()->after('verification_code');
            });
        }

        if (Schema::hasTable('staff_attendances') && ! Schema::hasColumn('staff_attendances', 'frontend_id')) {
            Schema::table('staff_attendances', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('employee_id', 60)->nullable()->after('staff_member_id');
                $table->string('staff_name', 140)->nullable()->after('employee_id');
                $table->string('staff_position', 120)->nullable()->after('staff_name');
                $table->string('department', 80)->nullable()->after('staff_position');
                $table->string('role', 80)->nullable()->after('department');
                $table->string('time_in', 20)->nullable()->after('check_in_at');
                $table->string('time_out', 20)->nullable()->after('check_out_at');
                $table->integer('total_minutes')->nullable()->after('time_out');
                $table->string('total_duration_label', 40)->nullable()->after('total_minutes');
                $table->integer('late_minutes')->nullable()->after('total_duration_label');
                $table->string('shift_name', 80)->nullable()->after('late_minutes');
                $table->text('correction_note')->nullable()->after('notes');
                $table->string('approved_by', 120)->nullable()->after('correction_note');
            });
        }

        if (Schema::hasTable('staff_leaves') && ! Schema::hasColumn('staff_leaves', 'frontend_id')) {
            Schema::table('staff_leaves', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('staff_name', 140)->nullable()->after('staff_member_id');
                $table->string('staff_position', 120)->nullable()->after('staff_name');
                $table->string('department', 80)->nullable()->after('staff_position');
                $table->string('role', 80)->nullable()->after('department');
                $table->string('rejoining_date', 30)->nullable()->after('end_date');
                $table->string('attachment_name')->nullable()->after('reason');
                $table->longText('attachment_data_url')->nullable()->after('attachment_name');
            });
        }

        if (Schema::hasTable('staff_payrolls') && ! Schema::hasColumn('staff_payrolls', 'frontend_id')) {
            Schema::table('staff_payrolls', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('employee_id', 60)->nullable()->after('staff_member_id');
                $table->string('staff_name', 140)->nullable()->after('employee_id');
                $table->string('department', 80)->nullable()->after('staff_name');
                $table->string('role', 80)->nullable()->after('department');
                $table->decimal('overtime_pay', 12, 2)->default(0)->after('allowances');
                $table->decimal('bonus', 12, 2)->default(0)->after('overtime_pay');
                $table->decimal('advance_adjustment', 12, 2)->default(0)->after('deductions');
                $table->string('account_number', 80)->nullable()->after('payment_method');
                $table->string('account_id', 80)->nullable()->after('account_number');
                $table->string('reference_no', 100)->nullable()->after('account_id');
                $table->string('approved_by', 120)->nullable()->after('status');
                $table->timestamp('approved_at')->nullable()->after('approved_by');
                $table->string('paid_by', 120)->nullable()->after('paid_at');
                $table->text('notes')->nullable()->after('paid_by');
                $table->boolean('financial_posted')->default(false)->after('notes');
            });
        }

        if (Schema::hasTable('hr_custom_roles') && ! Schema::hasColumn('hr_custom_roles', 'frontend_id')) {
            Schema::table('hr_custom_roles', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('base_role', 80)->default('Staff')->after('description');
                $table->json('allowed_modules')->nullable()->after('base_role');
                $table->json('allowed_actions')->nullable()->after('allowed_modules');
                $table->string('created_by', 120)->nullable()->after('is_active');
            });
        }

        if (Schema::hasTable('hr_activity_logs') && ! Schema::hasColumn('hr_activity_logs', 'frontend_id')) {
            Schema::table('hr_activity_logs', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('actor_role', 80)->nullable()->after('actor_name');
                $table->string('target_staff_name', 140)->nullable()->after('target');
                $table->string('action_type', 80)->nullable()->after('action');
                $table->text('details_text')->nullable()->after('details');
                $table->text('reason')->nullable()->after('details_text');
            });
        }

        if (Schema::hasTable('operation_tasks') && ! Schema::hasColumn('operation_tasks', 'frontend_id')) {
            Schema::table('operation_tasks', function (Blueprint $table): void {
                $table->string('frontend_id', 80)->nullable()->unique()->after('id');
                $table->string('assigned_to', 120)->nullable()->after('assignee_staff_id');
                $table->string('deadline', 30)->nullable()->after('due_date');
            });
        }

        if (! Schema::hasTable('hr_job_vacancies')) {
            Schema::create('hr_job_vacancies', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('title');
                $table->string('department', 80);
                $table->string('target_role', 80)->default('Staff');
                $table->unsignedInteger('openings')->default(1);
                $table->string('employment_type', 40)->default('Full-Time');
                $table->string('location', 160)->nullable();
                $table->string('salary_range', 120)->nullable();
                $table->text('description')->nullable();
                $table->string('posted_date', 30)->nullable();
                $table->string('closing_date', 30)->nullable();
                $table->string('status', 30)->default('Open')->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_candidates')) {
            Schema::create('hr_candidates', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('vacancy_id', 80)->nullable()->index();
                $table->string('vacancy_title')->nullable();
                $table->string('name');
                $table->string('phone', 40)->nullable();
                $table->string('email', 180)->nullable();
                $table->decimal('experience_years', 5, 1)->default(0);
                $table->decimal('expected_salary', 12, 2)->nullable();
                $table->string('cv_file_name')->nullable();
                $table->longText('cv_data_url')->nullable();
                $table->text('cv_note')->nullable();
                $table->string('interview_date', 30)->nullable();
                $table->string('interview_time', 30)->nullable();
                $table->string('interview_mode', 40)->nullable();
                $table->text('interview_note')->nullable();
                $table->string('stage', 40)->default('Applied')->index();
                $table->text('rejection_reason')->nullable();
                $table->unsignedBigInteger('hired_staff_id')->nullable();
                $table->string('applied_date', 30)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_onboardings')) {
            Schema::create('hr_onboardings', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->unsignedBigInteger('staff_id')->nullable()->index();
                $table->string('staff_name');
                $table->string('department', 80)->nullable();
                $table->string('assigned_role', 80)->default('Staff');
                $table->string('joining_date', 30)->nullable();
                $table->string('mentor_name', 120)->nullable();
                $table->boolean('account_setup_completed')->default(false);
                $table->boolean('documents_verified')->default(false);
                $table->boolean('training_completed')->default(false);
                $table->json('checklist')->nullable();
                $table->string('status', 30)->default('Pending')->index();
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_trainings')) {
            Schema::create('hr_trainings', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('title');
                $table->text('description')->nullable();
                $table->string('category', 80)->default('Sales & Service');
                $table->string('trainer', 120)->nullable();
                $table->string('schedule_date', 30)->nullable();
                $table->string('schedule_time', 30)->nullable();
                $table->string('duration', 60)->nullable();
                $table->decimal('cost', 12, 2)->default(0);
                $table->string('mode', 40)->default('In-Person');
                $table->text('materials_note')->nullable();
                $table->string('material_url', 500)->nullable();
                $table->json('enrollments')->nullable();
                $table->string('status', 30)->default('Upcoming')->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_employee_documents')) {
            Schema::create('hr_employee_documents', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->unsignedBigInteger('staff_id')->nullable()->index();
                $table->string('staff_name');
                $table->string('category', 80)->default('Other');
                $table->string('title');
                $table->text('description')->nullable();
                $table->string('issue_date', 30)->nullable();
                $table->string('file_name')->nullable();
                $table->longText('file_data_url')->nullable();
                $table->string('file_size_label', 40)->nullable();
                $table->string('expiry_date', 30)->nullable();
                $table->string('visibility', 40)->default('Employee Visible');
                $table->string('emergency_contact_name', 120)->nullable();
                $table->string('emergency_contact_phone', 40)->nullable();
                $table->string('emergency_relation', 80)->nullable();
                $table->text('notes')->nullable();
                $table->string('uploaded_by', 120)->nullable();
                $table->string('uploaded_at', 40)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_profile_requests')) {
            Schema::create('hr_profile_requests', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->unsignedBigInteger('staff_id')->nullable()->index();
                $table->string('staff_name');
                $table->string('field', 40)->default('other');
                $table->string('current_value')->nullable();
                $table->string('requested_value');
                $table->text('reason')->nullable();
                $table->string('status', 30)->default('Pending')->index();
                $table->string('reviewed_by', 120)->nullable();
                $table->string('reviewed_at', 40)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_notices')) {
            Schema::create('hr_notices', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('title');
                $table->text('message');
                $table->string('priority', 30)->default('Normal');
                $table->string('audience', 80)->default('All Staff');
                $table->string('published_by', 120)->nullable();
                $table->string('published_at', 40)->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_holidays')) {
            Schema::create('hr_holidays', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->string('title');
                $table->string('date', 30)->index();
                $table->string('type', 60)->default('Public Holiday');
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_offboardings')) {
            Schema::create('hr_offboardings', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->unsignedBigInteger('staff_id')->nullable()->index();
                $table->string('staff_name');
                $table->string('staff_role', 80)->nullable();
                $table->string('department', 80)->nullable();
                $table->string('responsible_hr', 120)->nullable();
                $table->string('exit_type', 40)->default('Resignation');
                $table->string('notice_date', 30)->nullable();
                $table->string('exit_date', 30)->nullable();
                $table->text('reason')->nullable();
                $table->string('exit_interview_date', 30)->nullable();
                $table->text('exit_interview_notes')->nullable();
                $table->decimal('pending_salary', 12, 2)->default(0);
                $table->decimal('outstanding_dues', 12, 2)->default(0);
                $table->decimal('advance_settlement', 12, 2)->default(0);
                $table->json('company_items')->nullable();
                $table->json('clearance_checklist')->nullable();
                $table->boolean('account_access_disabled')->default(false);
                $table->json('exit_documents_issued')->nullable();
                $table->string('status', 40)->default('Initiated')->index();
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('hr_performance_reviews')) {
            Schema::create('hr_performance_reviews', function (Blueprint $table): void {
                $table->id();
                $table->string('frontend_id', 80)->nullable()->unique();
                $table->unsignedBigInteger('staff_id')->nullable()->index();
                $table->string('employee_id', 60)->nullable();
                $table->string('staff_name');
                $table->string('department', 80)->nullable();
                $table->string('role', 80)->default('Staff');
                $table->string('business_category', 40)->default('All');
                $table->string('period_type', 40)->default('Monthly');
                $table->string('period_label', 80);
                $table->string('reviewer_name', 120);
                $table->unsignedTinyInteger('goals_score')->default(80);
                $table->unsignedTinyInteger('kpi_score')->default(80);
                $table->unsignedTinyInteger('attendance_score')->default(80);
                $table->unsignedTinyInteger('overall_score')->default(80);
                $table->string('rating_label', 40)->default('Good');
                $table->text('goals_summary')->nullable();
                $table->text('manager_feedback')->nullable();
                $table->text('employee_feedback')->nullable();
                $table->text('achievements')->nullable();
                $table->text('improvement_plan')->nullable();
                $table->string('status', 30)->default('Draft')->index();
                $table->string('approved_by', 120)->nullable();
                $table->string('approved_at', 40)->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('hr_performance_reviews');
        Schema::dropIfExists('hr_offboardings');
        Schema::dropIfExists('hr_holidays');
        Schema::dropIfExists('hr_notices');
        Schema::dropIfExists('hr_profile_requests');
        Schema::dropIfExists('hr_employee_documents');
        Schema::dropIfExists('hr_trainings');
        Schema::dropIfExists('hr_onboardings');
        Schema::dropIfExists('hr_candidates');
        Schema::dropIfExists('hr_job_vacancies');
        Schema::dropIfExists('parlour_addons');
        Schema::dropIfExists('parlour_categories');
        Schema::dropIfExists('parlour_branches');
    }
};
