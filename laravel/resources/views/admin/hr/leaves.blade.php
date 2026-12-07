@extends('layouts.admin')
@section('page_title', 'Staff Leave Management')
@section('breadcrumbs', 'HR & Staff / Leaves')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.hr.leaves.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Submit Leave Request</h2>
        <select name="staff_member_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($staff as $member)
                <option value="{{ $member->id }}">{{ $member->name }}</option>
            @endforeach
        </select>
        <select name="leave_type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Casual','Sick','Annual','Unpaid'] as $type)
                <option value="{{ $type }}">{{ $type }}</option>
            @endforeach
        </select>
        <div class="grid grid-cols-2 gap-2">
            <input type="date" name="start_date" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="date" name="end_date" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <textarea name="reason" rows="2" placeholder="Reason..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Submit Request</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Staff</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Dates</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Decision</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($leaves as $lv)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $lv->staff?->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $lv->leave_type }}</td>
                        <td class="px-4 py-3 text-xs">{{ $lv->start_date }} &rarr; {{ $lv->end_date }}</td>
                        <td class="px-4 py-3">{{ $lv->status }}</td>
                        <td class="px-4 py-3 text-right space-x-1">
                            @if($lv->status === 'Pending')
                                <form method="POST" action="{{ route('admin.hr.leaves.decide', $lv) }}" class="inline">
                                    @csrf
                                    @method('PATCH')
                                    <button type="submit" name="status" value="Approved" class="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold">Approve</button>
                                    <button type="submit" name="status" value="Rejected" class="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold">Reject</button>
                                </form>
                            @else
                                <span class="text-xs text-slate-500">{{ $lv->approved_by ?? 'Decided' }}</span>
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No leave requests yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $leaves->links() }}</div>
    </div>
</div>
@endsection
