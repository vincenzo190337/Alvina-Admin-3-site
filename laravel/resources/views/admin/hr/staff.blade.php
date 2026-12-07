@extends('layouts.admin')
@section('page_title', 'Staff Directory')
@section('breadcrumbs', 'HR & Staff / Staff Directory')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.hr.staff.store') }}" class="alvina-card p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Staff Member</h2>
        <input type="text" name="employee_id" required placeholder="Employee ID (e.g. ALV-101)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        <input type="text" name="name" required placeholder="Full Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="email" name="email" required placeholder="Login Email" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" placeholder="Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-2">
            <select name="role" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                @foreach(['Manager','Staff','Cashier','Parlour Artist','Accountant','Founder'] as $r)
                    <option value="{{ $r }}">{{ $r }}</option>
                @endforeach
            </select>
            <input type="text" name="department" placeholder="Department" value="Operations" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <input type="number" step="0.01" name="basic_salary" placeholder="Basic Monthly Salary (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="password" name="password" required minlength="8" placeholder="Initial Password (min 8 chars)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Staff Account</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">ID</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Role / Dept</th><th class="px-4 py-3">Salary</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($staff as $member)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $member->employee_id }}</td>
                        <td class="px-4 py-3 font-medium">
                            <a href="{{ route('admin.hr.staff.show', $member) }}" class="text-[#A085AB] hover:underline">{{ $member->name }}</a>
                            <div class="text-xs text-slate-500">{{ $member->email }}</div>
                        </td>
                        <td class="px-4 py-3">{{ $member->role }}<div class="text-xs text-slate-500">{{ $member->department }}</div></td>
                        <td class="px-4 py-3">৳{{ number_format((float) ($member->basic_salary ?? 0), 0) }}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded text-xs {{ $member->status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600' }}">{{ $member->status }}</span></td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.hr.staff.status', $member) }}">
                                @csrf
                                <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold">Toggle</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No staff members added yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $staff->links() }}</div>
    </div>
</div>
@endsection
