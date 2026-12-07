@extends('layouts.admin')
@section('page_title', 'Performance & Training')
@section('breadcrumbs', 'HR & Staff / Performance & Training')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Employee ID</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Role</th><th class="px-4 py-3">Department</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($staff as $member)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $member->employee_id }}</td>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.hr.staff.show', $member) }}" class="text-[#A085AB] hover:underline">{{ $member->name }}</a></td>
                    <td class="px-4 py-3">{{ $member->role }}</td>
                    <td class="px-4 py-3">{{ $member->department }}</td>
                    <td class="px-4 py-3">{{ $member->status }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No staff profiles available.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
