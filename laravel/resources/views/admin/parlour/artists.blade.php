@extends('layouts.admin')

@section('title', 'Artists — Beauty Parlour')
@section('page_title', 'Beauty Parlour Artists')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Artists</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach(['list' => 'Artist List', 'add' => 'Add Artist (HR Link)', 'attendance' => 'HR Attendance', 'rooms' => 'Room & Chair Allocation', 'performance' => 'Performance & Commission'] as $k => $lbl)
        <a href="{{ route('admin.parlour.artists', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'list') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'list') === 'add')
    <div class="alvina-card p-5 max-w-3xl">
        <h3 class="text-sm font-bold mb-3">Add Beauty Specialist / Artist (Connected to HR Staff)</h3>
        <form method="POST" action="{{ route('admin.parlour.artists.store') }}" class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            @csrf
            <select name="staff_member_id" class="rounded-lg border border-slate-200 px-3 py-2">
                <option value="">-- Link Existing HR Staff Member --</option>
                @foreach($hrStaff as $st)<option value="{{ $st->id }}">{{ $st->name }} ({{ $st->employee_id }})</option>@endforeach
            </select>
            <input type="text" name="name_en" required placeholder="Artist Full Name *" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="text" name="employee_id" placeholder="Employee ID" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="text" name="phone" placeholder="Phone Number" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="text" name="specialty" placeholder="Specialization (e.g. Bridal & Hair)" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="number" name="experience_years" value="2" placeholder="Years of Experience" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="number" step="0.1" name="commission_percent" value="10" placeholder="Commission (%)" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="text" name="room_chair_default" placeholder="Default Room / Chair (e.g. Bridal Suite 1)" class="rounded-lg border border-slate-200 px-3 py-2">
            <div class="md:col-span-2"><button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Artist</button></div>
        </form>
    </div>

@elseif(($tab ?? 'list') === 'attendance')
    <div class="alvina-card p-4">
        <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-bold">Artist &amp; Staff Attendance (Shared HR Attendance Log)</h3>
            <a href="{{ route('admin.hr.attendance') }}" class="text-xs font-semibold text-slate-600 hover:underline">Open Full HR Attendance &rarr;</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Date</th><th>Staff Name</th><th>Shift</th><th>Time In / Out</th><th>Status</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($attendances as $att)
                    <tr>
                        <td class="py-2 tabular-nums">{{ $att->date }}</td>
                        <td class="py-2 font-semibold">{{ $att->staff_name ?: $att->staffMember?->name }}</td>
                        <td class="py-2">{{ $att->shift_name ?: 'Regular' }}</td>
                        <td class="py-2 tabular-nums">{{ $att->time_in ?: '-' }} / {{ $att->time_out ?: '-' }}</td>
                        <td class="py-2">{{ $att->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="py-6 text-center text-slate-400">No attendance logs synced yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@elseif(($tab ?? 'list') === 'rooms')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Allocate Room / Chair</h3>
            <form method="POST" action="{{ route('admin.parlour.rooms.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="code" required placeholder="Code (e.g. CH-01, BR-SUITE)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="name" required placeholder="Station Name" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="kind" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Chair">Styling Chair</option>
                    <option value="Room">Private Facial Room</option>
                    <option value="Suite">Bridal Suite</option>
                    <option value="Wash Station">Hair Wash Station</option>
                </select>
                <select name="assigned_artist_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Unassigned / Shared</option>
                    @foreach($artists as $art)<option value="{{ $art->id }}">{{ $art->name_en }}</option>@endforeach
                </select>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Station</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Studio Rooms &amp; Chairs</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Station</th><th>Kind</th><th>Assigned Artist</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($roomsChairs as $rc)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $rc->code }}</td>
                            <td class="py-2 font-semibold">{{ $rc->name }}</td>
                            <td class="py-2">{{ $rc->kind }}</td>
                            <td class="py-2">{{ $rc->assignedArtist?->name_en ?: 'Shared' }}</td>
                            <td class="py-2 font-semibold">{{ $rc->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="py-6 text-center text-slate-400">No rooms or chairs configured yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'list') === 'performance')
    <div class="alvina-card p-4">
        <h3 class="text-sm font-bold mb-3">Artist Performance &amp; Revenue Contribution</h3>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Artist</th><th>Total Appointments</th><th>Completed</th><th>Revenue Generated</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($performanceStats as $ps)
                    <tr>
                        <td class="py-2 font-semibold">{{ $ps->specialist_name }}</td>
                        <td class="py-2 tabular-nums">{{ $ps->jobs }}</td>
                        <td class="py-2 tabular-nums">{{ $ps->completed_jobs }}</td>
                        <td class="py-2 font-bold tabular-nums">৳{{ number_format($ps->revenue, 2) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="py-6 text-center text-slate-400">No performance metrics available yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@else
    <div class="alvina-card p-4 overflow-x-auto">
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Emp ID</th><th>Artist Name</th><th>Specialization</th><th>Exp</th><th>Commission</th><th>Station</th><th>Status</th><th class="text-right">Action</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @foreach($artists as $art)
                    <tr>
                        <td class="py-2 font-mono">{{ $art->employee_id ?: ('ART-' . $art->id) }}</td>
                        <td class="py-2 font-semibold">{{ $art->name_en }}<div class="text-[10px] text-slate-400">{{ $art->phone }}</div></td>
                        <td class="py-2">{{ $art->specialty ?: 'Senior Artist' }}</td>
                        <td class="py-2 tabular-nums">{{ $art->experience_years ?? 1 }} yrs</td>
                        <td class="py-2 tabular-nums">{{ number_format($art->commission_percent ?? 0, 1) }}%</td>
                        <td class="py-2">{{ $art->room_chair_default ?: '-' }}</td>
                        <td class="py-2">{{ $art->is_active ? 'Active' : 'Off' }}</td>
                        <td class="py-2 text-right"><form method="POST" action="{{ route('admin.parlour.artists.destroy', $art) }}">@csrf @method('DELETE')<button class="px-2 py-1 rounded border border-red-200 text-red-700">Remove</button></form></td>
                    </tr>
                @endforeach
            </tbody>
        </table>
        <div class="mt-4">{{ $artists->links() }}</div>
    </div>
@endif
@endsection
