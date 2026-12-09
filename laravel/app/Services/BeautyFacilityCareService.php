<?php

namespace App\Services;

use App\Models\BeautyCleaningSchedule;
use App\Models\BeautyCleaningTask;
use App\Models\BeautyEquipment;
use App\Models\BeautyInspection;
use App\Models\BeautyMaintenanceRecord;
use App\Models\BeautySafetyIncident;
use App\Models\BeautySterilizationRecord;
use Illuminate\Support\Str;

class BeautyFacilityCareService
{
    public function overview(): array
    {
        return [
            'pending_cleaning_tasks' => BeautyCleaningTask::whereIn('status', ['Pending', 'In Progress'])->count(),
            'completed_cleaning_today' => BeautyCleaningTask::whereDate('task_date', today())->whereIn('status', ['Completed', 'Verified'])->count(),
            'sterilizations_today' => BeautySterilizationRecord::whereDate('sterilized_at', today())->count(),
            'equipment_due_maintenance' => BeautyEquipment::where('condition_status', '!=', 'Operational')->count(),
            'open_incidents' => BeautySafetyIncident::whereIn('status', ['Open', 'Investigating'])->count(),
            'last_inspection' => BeautyInspection::latest('inspection_date')->first(),
        ];
    }

    public function createRecord(string $kind, array $data, string $actor = 'Admin')
    {
        return match ($kind) {
            'cleaning_task' => BeautyCleaningTask::create([
                'schedule_id' => $data['schedule_id'] ?? null,
                'task_title' => $data['title'] ?? 'Sanitization Task',
                'area_name' => $data['area_name'] ?? 'Salon Floor',
                'task_date' => $data['task_date'] ?? now()->toDateString(),
                'assigned_to' => $data['assigned_to'] ?? $actor,
                'status' => $data['status'] ?? 'Pending',
                'notes' => $data['notes'] ?? null,
            ]),
            'cleaning_schedule' => BeautyCleaningSchedule::create([
                'title' => $data['title'] ?? 'Daily Station Sanitization',
                'frequency' => $data['frequency'] ?? 'Daily',
                'target_area' => $data['target_area'] ?? 'Room',
                'room_chair_id' => $data['room_chair_id'] ?? null,
                'assigned_staff' => $data['assigned_staff'] ?? $actor,
                'checklist_items' => $data['checklist_items'] ?? null,
                'next_due_date' => $data['next_due_date'] ?? now()->toDateString(),
                'is_active' => true,
            ]),
            'sterilization' => BeautySterilizationRecord::create([
                'batch_code' => 'STR-' . strtoupper(Str::random(6)),
                'equipment_id' => $data['equipment_id'] ?? null,
                'tools_summary' => $data['tools_summary'] ?? ($data['title'] ?? 'Scissors, Tweezers, Brushes'),
                'method' => $data['method'] ?? 'UV Cabinet & Autoclave',
                'duration_minutes' => max(5, (int) ($data['duration_minutes'] ?? 30)),
                'chemical_used' => $data['chemical_used'] ?? null,
                'performed_by' => $data['performed_by'] ?? $actor,
                'verified_by' => $data['verified_by'] ?? null,
                'status' => $data['status'] ?? 'Completed',
                'sterilized_at' => now(),
                'notes' => $data['notes'] ?? null,
            ]),
            'equipment' => BeautyEquipment::create([
                'equipment_code' => 'EQP-' . strtoupper(Str::random(6)),
                'name' => $data['title'] ?? 'Salon Equipment',
                'category' => $data['category'] ?? 'Styling Tool',
                'brand_model' => $data['brand_model'] ?? null,
                'serial_number' => $data['serial_number'] ?? null,
                'room_chair_id' => $data['room_chair_id'] ?? null,
                'purchase_date' => $data['purchase_date'] ?? null,
                'warranty_expiry' => $data['warranty_expiry'] ?? null,
                'next_service_date' => $data['next_service_date'] ?? null,
                'condition_status' => $data['condition_status'] ?? 'Operational',
                'notes' => $data['notes'] ?? null,
            ]),
            'maintenance' => BeautyMaintenanceRecord::create([
                'record_no' => 'MNT-' . strtoupper(Str::random(6)),
                'equipment_id' => $data['equipment_id'] ?? null,
                'record_type' => $data['record_type'] ?? 'Maintenance',
                'issue_or_service' => $data['title'] ?? 'Routine Calibration & Check',
                'vendor_or_technician' => $data['vendor_or_technician'] ?? null,
                'cost' => max(0, (float) ($data['cost'] ?? 0)),
                'scheduled_date' => $data['scheduled_date'] ?? now()->toDateString(),
                'status' => $data['status'] ?? 'Scheduled',
                'notes' => $data['notes'] ?? null,
            ]),
            'incident' => BeautySafetyIncident::create([
                'incident_no' => 'INC-' . strtoupper(Str::random(6)),
                'incident_at' => now(),
                'category' => $data['category'] ?? 'Product Sensitivity',
                'severity' => $data['severity'] ?? 'Low',
                'affected_person' => $data['affected_person'] ?? null,
                'customer_id' => $data['customer_id'] ?? null,
                'parlour_artist_id' => $data['parlour_artist_id'] ?? null,
                'description' => $data['notes'] ?? ($data['title'] ?? 'Reported safety incident'),
                'immediate_action' => $data['immediate_action'] ?? null,
                'preventive_action' => $data['preventive_action'] ?? null,
                'reported_by' => $actor,
                'status' => 'Open',
            ]),
            'inspection' => BeautyInspection::create([
                'audit_code' => 'AUD-' . strtoupper(Str::random(6)),
                'inspection_date' => $data['inspection_date'] ?? now()->toDateString(),
                'inspector_name' => $data['inspector_name'] ?? $actor,
                'scope' => $data['title'] ?? 'Full Hygiene & Safety Audit',
                'score_percent' => min(100, max(0, (int) ($data['score_percent'] ?? 95))),
                'findings' => $data['notes'] ?? null,
                'corrective_actions' => $data['corrective_actions'] ?? null,
                'next_audit_date' => $data['next_audit_date'] ?? now()->addMonth()->toDateString(),
                'status' => $data['status'] ?? 'Passed',
            ]),
            default => throw new \RuntimeException("Unsupported Facility Care record kind: {$kind}"),
        };
    }

    public function completeCleaningTask(int $taskId, string $actor): BeautyCleaningTask
    {
        $task = BeautyCleaningTask::findOrFail($taskId);
        $task->update([
            'status' => 'Verified',
            'verified_by' => $actor,
            'completed_at' => now(),
        ]);

        return $task->fresh();
    }
}
