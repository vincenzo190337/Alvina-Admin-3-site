@extends('layouts.admin')
@section('page_title', 'Staff Shifts & Roster')
@section('breadcrumbs', 'HR & Staff / Shifts')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.hr.shifts.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Assign Staff Shift</h2>
        <select name="staff_member_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($staff as $member)
                <option value="{{ $member->id }}">{{ $member->name }}</option>
            @endforeach
        </select>
        <select name="store_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Main Branch (Mohammadpur, Dhaka)</option>
            @foreach($stores as $store)
                <option value="{{ $store->id }}">{{ $store->name }}</option>
            @endforeach
        </select>
        <input type="text" name="shift_name" required placeholder="Shift Name (e.g. Morning, Evening)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-2">
            <input type="text" name="start_time" value="10:00" required placeholder="Start Time" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="end_time" value="20:00" required placeholder="End Time" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Assign Shift</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Staff</th><th class="px-4 py-3">Branch</th><th class="px-4 py-3">Shift</th><th class="px-4 py-3">Timing</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($shifts as $shift)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $shift->staffMember?->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $shift->store?->name ?? 'Main Hub' }}</td>
                        <td class="px-4 py-3">{{ $shift->shift_name }}</td>
                        <td class="px-4 py-3 text-xs">{{ $shift->start_time }} – {{ $shift->end_time }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No shift assignments yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $shifts->links() }}</div>
    </div>
</div>
@endsection
