@extends('layouts.admin')
@section('page_title', 'Staff Attendance')
@section('breadcrumbs', 'HR & Staff / Attendance')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.hr.attendance.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Record Daily Attendance</h2>
        <select name="staff_member_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($staff as $member)
                <option value="{{ $member->id }}">{{ $member->name }} ({{ $member->employee_id }})</option>
            @endforeach
        </select>
        <input type="date" name="work_date" value="{{ now()->toDateString() }}" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="status" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Present','Late','Absent','On Leave'] as $st)
                <option value="{{ $st }}">{{ $st }}</option>
            @endforeach
        </select>
        <input type="text" name="notes" placeholder="Notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Attendance</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Date</th><th class="px-4 py-3">Staff</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Notes</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($attendances as $att)
                    <tr>
                        <td class="px-4 py-3">{{ $att->work_date }}</td>
                        <td class="px-4 py-3 font-medium">{{ $att->staff?->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $att->status }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $att->notes ?? '-' }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No attendance records yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $attendances->links() }}</div>
    </div>
</div>
@endsection
