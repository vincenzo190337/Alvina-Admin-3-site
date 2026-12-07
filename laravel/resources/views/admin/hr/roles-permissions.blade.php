@extends('layouts.admin')
@section('page_title', 'Roles & Permissions Matrix')
@section('breadcrumbs', 'HR & Staff / Roles & Permissions')

@section('content')
<div class="space-y-4">
    @foreach($users as $user)
        <form method="POST" action="{{ route('admin.hr.roles.save') }}" class="alvina-card p-5 space-y-4">
            @csrf
            <input type="hidden" name="user_id" value="{{ $user->id }}">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 class="text-sm font-bold text-slate-900">{{ $user->name }}</h3>
                    <p class="text-xs text-slate-500">{{ $user->email }}</p>
                </div>
                <div class="flex items-center gap-2">
                    <select name="role" class="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white">
                        @foreach(['Founder','Manager','Staff','Cashier','Parlour Artist','Accountant'] as $role)
                            <option value="{{ $role }}" @selected($user->role === $role)>{{ $role }}</option>
                        @endforeach
                    </select>
                    <button type="submit" class="btn-alvina px-4 py-1.5 rounded-lg text-xs font-semibold">Save Permissions</button>
                </div>
            </div>
            @php $perms = is_array($user->granted_permissions) ? $user->granted_permissions : []; @endphp
            <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
                @foreach(['orders','products','inventory','website','couriers','customers','finance','hr','parlour','marketing','reports','settings'] as $perm)
                    <label class="flex items-center gap-1.5 border border-slate-200 rounded px-2.5 py-1.5">
                        <input type="checkbox" name="permissions[]" value="{{ $perm }}" @checked(in_array($perm, $perms, true))>
                        <span class="capitalize">{{ $perm }}</span>
                    </label>
                @endforeach
            </div>
        </form>
    @endforeach
</div>
@endsection
