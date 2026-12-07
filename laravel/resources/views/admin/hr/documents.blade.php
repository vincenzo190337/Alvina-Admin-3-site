@extends('layouts.admin')
@section('page_title', 'Staff Documents & ESS')
@section('breadcrumbs', 'HR & Staff / Documents & ESS')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Employee ID</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Email</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3 text-right">Profile</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($staff as $member)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $member->employee_id }}</td>
                    <td class="px-4 py-3 font-medium">{{ $member->name }}</td>
                    <td class="px-4 py-3">{{ $member->email }}</td>
                    <td class="px-4 py-3">{{ $member->phone ?? '-' }}</td>
                    <td class="px-4 py-3 text-right"><a href="{{ route('admin.hr.staff.show', $member) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Manage Profile</a></td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No staff documents found.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
