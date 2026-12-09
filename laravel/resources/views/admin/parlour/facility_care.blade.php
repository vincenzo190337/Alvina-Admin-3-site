@extends('layouts.admin')

@section('title', 'Facility Care — Beauty Parlour')
@section('page_title', 'Beauty Parlour Facility Care & Hygiene')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Facility Care</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach([
        'dashboard' => 'Facility Overview',
        'tasks' => 'Cleaning Tasks',
        'schedules' => 'Cleaning Schedules',
        'sterilization' => 'Tool Sterilization',
        'equipment' => 'Equipment & Appliances',
        'maintenance' => 'Maintenance & Repairs',
        'incidents' => 'Safety Incidents',
        'inspections' => 'Hygiene Audits',
    ] as $k => $lbl)
        <a href="{{ route('admin.parlour.facility_care', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'dashboard') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'dashboard') === 'tasks')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Assign Cleaning Task</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="cleaning_task">
                <input type="text" name="title" required placeholder="Task Title (e.g. Sanitize Bridal Suite) *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="area_name" required placeholder="Room / Chair / Zone *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="date" name="task_date" value="{{ today()->toDateString() }}" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="assigned_to" placeholder="Assigned Staff" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Create Task</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Cleaning Task Checklist</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Date</th><th>Task</th><th>Area</th><th>Assigned</th><th>Status</th><th class="text-right">Action</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($tasks as $t)
                        <tr>
                            <td class="py-2 tabular-nums">{{ $t->task_date?->toDateString() }}</td>
                            <td class="py-2 font-semibold">{{ $t->task_title }}</td>
                            <td class="py-2">{{ $t->area_name }}</td>
                            <td class="py-2">{{ $t->assigned_to ?: '-' }}</td>
                            <td class="py-2 font-semibold">{{ $t->status }}</td>
                            <td class="py-2 text-right">
                                @if($t->status !== 'Verified')
                                    <form method="POST" action="{{ route('admin.parlour.facility_care.tasks.complete', $t) }}" class="inline">
                                        @csrf
                                        <button type="submit" class="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold">Verify Clean</button>
                                    </form>
                                @else
                                    <span class="text-emerald-700">Verified ({{ $t->verified_by }})</span>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No cleaning tasks logged yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'dashboard') === 'schedules')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Create Cleaning Schedule</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="cleaning_schedule">
                <input type="text" name="title" required placeholder="Schedule Name *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="frequency" class="w-full rounded-lg border border-slate-200 px-3 py-2"><option value="Daily">Daily</option><option value="Weekly">Weekly</option><option value="Monthly">Monthly</option></select>
                <select name="target_area" class="w-full rounded-lg border border-slate-200 px-3 py-2"><option value="Room">Room</option><option value="Chair">Chair</option><option value="Equipment">Equipment</option><option value="Lobby">Lobby</option><option value="Washroom">Washroom</option></select>
                <input type="text" name="assigned_staff" placeholder="Responsible Staff" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <textarea name="checklist_items" rows="2" placeholder="Sanitization checklist items..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Schedule</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Recurring Cleaning Schedules</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Title</th><th>Frequency</th><th>Target Area</th><th>Assigned Staff</th><th>Next Due</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($schedules as $sc)
                        <tr>
                            <td class="py-2 font-semibold">{{ $sc->title }}</td>
                            <td class="py-2">{{ $sc->frequency }}</td>
                            <td class="py-2">{{ $sc->target_area }}</td>
                            <td class="py-2">{{ $sc->assigned_staff ?: '-' }}</td>
                            <td class="py-2 tabular-nums">{{ $sc->next_due_date?->toDateString() ?: '-' }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="py-6 text-center text-slate-400">No schedules defined yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'dashboard') === 'sterilization')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Log Tool Sterilization Batch</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="sterilization">
                <input type="text" name="tools_summary" required placeholder="Tools Sterilized (e.g. Scissors, Tweezers) *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="method" value="UV Cabinet & Autoclave" placeholder="Sterilization Method" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="number" name="duration_minutes" value="30" min="5" placeholder="Duration (min)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="chemical_used" placeholder="Disinfectant / Chemical (optional)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Record Sterilization</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Sterilization &amp; UV Log</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Batch</th><th>Tools</th><th>Method</th><th>Duration</th><th>Performed By</th><th>Time</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($sterilizations as $st)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $st->batch_code }}</td>
                            <td class="py-2 font-semibold">{{ $st->tools_summary }}</td>
                            <td class="py-2">{{ $st->method }}</td>
                            <td class="py-2 tabular-nums">{{ $st->duration_minutes }} min</td>
                            <td class="py-2">{{ $st->performed_by }}</td>
                            <td class="py-2 tabular-nums">{{ $st->sterilized_at?->format('d M Y H:i') }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No sterilization logs yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'dashboard') === 'equipment')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Register Salon Equipment</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="equipment">
                <input type="text" name="title" required placeholder="Equipment Name (e.g. HydraFacial Pro) *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="category" value="Facial & Skin Device" placeholder="Category" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="brand_model" placeholder="Brand / Model" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="status" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Operational">Operational</option><option value="Needs Maintenance">Needs Maintenance</option><option value="Under Repair">Under Repair</option>
                </select>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Add Equipment</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Equipment &amp; Appliances Register</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Equipment</th><th>Category</th><th>Brand/Model</th><th>Condition</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($equipmentList as $eq)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $eq->equipment_code }}</td>
                            <td class="py-2 font-semibold">{{ $eq->name }}</td>
                            <td class="py-2">{{ $eq->category }}</td>
                            <td class="py-2">{{ $eq->brand_model ?: '-' }}</td>
                            <td class="py-2 font-semibold">{{ $eq->condition_status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="py-6 text-center text-slate-400">No equipment registered yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'dashboard') === 'maintenance')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Schedule Maintenance / Repair</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="maintenance">
                <select name="equipment_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">General Facility / Unassigned</option>
                    @foreach($equipmentList as $eq)<option value="{{ $eq->id }}">{{ $eq->equipment_code }} · {{ $eq->name }}</option>@endforeach
                </select>
                <select name="record_type" class="w-full rounded-lg border border-slate-200 px-3 py-2"><option value="Maintenance">Scheduled Maintenance</option><option value="Repair">Repair Ticket</option></select>
                <input type="text" name="title" required placeholder="Service / Issue Description *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="vendor_or_technician" placeholder="Vendor / Technician" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="number" step="0.01" min="0" name="cost" value="0" placeholder="Estimated Cost (৳)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Maintenance Log</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Maintenance &amp; Repair Tickets</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Ref #</th><th>Equipment</th><th>Type</th><th>Issue</th><th>Cost</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($maintenances as $mt)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $mt->record_no }}</td>
                            <td class="py-2">{{ $mt->equipment?->name ?? 'General Facility' }}</td>
                            <td class="py-2">{{ $mt->record_type }}</td>
                            <td class="py-2 font-semibold">{{ $mt->issue_or_service }}</td>
                            <td class="py-2 tabular-nums">৳{{ number_format((float)$mt->cost, 0) }}</td>
                            <td class="py-2 font-semibold">{{ $mt->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No maintenance records yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'dashboard') === 'incidents')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Report Safety Incident</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="incident">
                <select name="category" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Product Sensitivity">Product Sensitivity</option><option value="Minor Burn">Minor Burn</option><option value="Slip/Fall">Slip/Fall</option><option value="Hygiene Breach">Hygiene Breach</option><option value="Equipment Fault">Equipment Fault</option>
                </select>
                <select name="severity" class="w-full rounded-lg border border-slate-200 px-3 py-2"><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option></select>
                <input type="text" name="affected_person" placeholder="Affected Person" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <textarea name="notes" required rows="3" placeholder="Incident description &amp; immediate action..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Log Safety Incident</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Safety Incident Register</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Incident #</th><th>Date</th><th>Category</th><th>Severity</th><th>Description</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($incidents as $inc)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $inc->incident_no }}</td>
                            <td class="py-2 tabular-nums">{{ $inc->incident_at?->format('d M Y H:i') }}</td>
                            <td class="py-2">{{ $inc->category }}</td>
                            <td class="py-2 font-semibold">{{ $inc->severity }}</td>
                            <td class="py-2">{{ $inc->description }}</td>
                            <td class="py-2 font-semibold">{{ $inc->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">Zero safety incidents recorded.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'dashboard') === 'inspections')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Record Hygiene Inspection</h3>
            <form method="POST" action="{{ route('admin.parlour.facility_care.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="hidden" name="record_kind" value="inspection">
                <input type="text" name="title" required value="Full Hygiene &amp; Safety Audit" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="number" name="score_percent" min="0" max="100" value="98" required placeholder="Score %" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="status" class="w-full rounded-lg border border-slate-200 px-3 py-2"><option value="Passed">Passed</option><option value="Needs Action">Needs Action</option><option value="Failed">Failed</option></select>
                <textarea name="findings" rows="2" placeholder="Inspection findings..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Audit Report</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Hygiene &amp; Safety Audits</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Audit #</th><th>Date</th><th>Scope</th><th>Inspector</th><th>Score</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($inspections as $ins)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $ins->audit_code }}</td>
                            <td class="py-2 tabular-nums">{{ $ins->inspection_date?->toDateString() }}</td>
                            <td class="py-2 font-semibold">{{ $ins->scope }}</td>
                            <td class="py-2">{{ $ins->inspector_name }}</td>
                            <td class="py-2 tabular-nums font-bold">{{ $ins->score_percent }}%</td>
                            <td class="py-2 font-semibold">{{ $ins->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No hygiene audits recorded yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@else
    <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Pending Cleaning</div><div class="text-2xl font-bold tabular-nums mt-1">{{ $overview['pending_cleaning_tasks'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Verified Today</div><div class="text-2xl font-bold tabular-nums mt-1 text-emerald-700">{{ $overview['verified_today'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Sterilized Today</div><div class="text-2xl font-bold tabular-nums mt-1">{{ $overview['sterilizations_today'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Equipment Attention</div><div class="text-2xl font-bold tabular-nums mt-1 text-amber-700">{{ $overview['equipment_attention'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Open Incidents</div><div class="text-2xl font-bold tabular-nums mt-1 text-red-700">{{ $overview['open_incidents'] ?? 0 }}</div></div>
    </div>

    <div class="alvina-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
            <h3 class="text-sm font-bold">Hygiene &amp; Facility Care Operations</h3>
            <p class="text-slate-500">Manage room/chair sanitization, UV tool sterilization batches, equipment calibration, repairs, safety incidents, and compliance audits.</p>
        </div>
        <div class="flex gap-2">
            <a href="{{ route('admin.parlour.facility_care', ['tab' => 'tasks']) }}" class="px-3 py-2 rounded-lg bg-slate-900 text-white font-semibold">Cleaning Tasks</a>
            <a href="{{ route('admin.parlour.facility_care', ['tab' => 'sterilization']) }}" class="px-3 py-2 rounded-lg border border-slate-200 font-semibold">Sterilization Log</a>
        </div>
    </div>
@endif
@endsection
