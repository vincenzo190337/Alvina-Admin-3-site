@extends('layouts.admin')
@section('page_title', 'Staff Profile: ' . $member->name)
@section('breadcrumbs', 'HR & Staff / Staff / ' . $member->name)

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" action="{{ route('admin.hr.staff.update', $member) }}" class="alvina-card p-5 space-y-4">
        @csrf
        @method('PATCH')
        <h2 class="text-base font-semibold text-slate-900">Edit Staff Details ({{ $member->employee_id }})</h2>
        <input type="text" name="name" value="{{ $member->name }}" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" value="{{ $member->phone }}" placeholder="Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-3">
            <input type="text" name="role" value="{{ $member->role }}" required placeholder="Role" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="department" value="{{ $member->department }}" placeholder="Department" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="grid grid-cols-2 gap-3">
            <input type="text" name="designation" value="{{ $member->designation }}" placeholder="Designation" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.01" name="basic_salary" value="{{ $member->basic_salary }}" placeholder="Salary (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Profile</button>
    </form>

    <form method="POST" action="{{ route('admin.hr.staff.reset-password', $member) }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Reset Staff Login Password</h2>
        <input type="password" name="password" required minlength="8" placeholder="New Password (min 8 chars)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="password" name="password_confirmation" required minlength="8" placeholder="Confirm New Password" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="px-5 py-2.5 rounded-lg border border-rose-300 text-rose-700 text-sm font-semibold hover:bg-rose-50">Update Password</button>
    </form>
</div>
@endsection
