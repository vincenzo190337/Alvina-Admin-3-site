@extends('layouts.admin')

@section('page_title', 'Staff & HR')

@section('content')
<form method="POST" action="{{ route('admin.hr.staff.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Add Staff Member / Admin User</h2>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input type="text" name="employee_id" required placeholder="Employee ID (e.g. EMP-01)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="name" required placeholder="Full Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="email" name="email" required placeholder="Email Address" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" placeholder="Phone" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="role" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="Manager">Manager</option>
            <option value="Staff">Staff</option>
            <option value="Admin">Admin</option>
            <option value="Super Admin">Super Admin</option>
        </select>
        <input type="password" name="password" required minlength="8" placeholder="Password (min 8 chars)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-medium">Create Staff Account</button>
</form>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">ID</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Email</th><th class="px-4 py-3">Role</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($staff as $member)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $member->employee_id }}</td>
                    <td class="px-4 py-3">{{ $member->name }}</td>
                    <td class="px-4 py-3">{{ $member->email }}</td>
                    <td class="px-4 py-3">{{ $member->role }}</td>
                    <td class="px-4 py-3">{{ $member->status }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No staff records yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
