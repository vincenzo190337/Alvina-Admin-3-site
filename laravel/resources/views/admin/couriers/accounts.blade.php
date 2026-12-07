@extends('layouts.admin')
@section('page_title', 'Courier Accounts & API Credentials')
@section('breadcrumbs', 'Couriers / Accounts')

@section('content')
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
    @foreach($supportedCouriers as $code => $name)
        @php
            $record = $couriers[$code] ?? null;
            $stat = $courierStats[$code] ?? ['total' => 0, 'delivered' => 0, 'success_rate' => 0];
            $isActive = (bool) ($record?->is_active ?? false);
        @endphp
        <div class="alvina-card p-5 space-y-4">
            <div class="flex items-center justify-between">
                <div>
                    <h3 class="text-sm font-bold text-slate-900">{{ $name }}</h3>
                    <p class="text-xs text-slate-500">Code: {{ $code }} &bull; Success: {{ $stat['success_rate'] }}%</p>
                </div>
                <form method="POST" action="{{ route('admin.couriers.toggle', $code) }}">
                    @csrf
                    <button type="submit" class="px-2.5 py-1 rounded text-xs font-semibold {{ $isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600' }}">
                        {{ $isActive ? 'Active' : 'Inactive' }}
                    </button>
                </form>
            </div>

            <form method="POST" action="{{ route('admin.couriers.accounts.save') }}" class="space-y-3 border-t border-slate-100 pt-3">
                @csrf
                <input type="hidden" name="courier_code" value="{{ $code }}">
                <div class="grid grid-cols-2 gap-2">
                    <select name="mode" class="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white">
                        <option value="Live">Live Mode</option>
                        <option value="Sandbox">Sandbox Mode</option>
                    </select>
                    <label class="flex items-center gap-1.5 text-xs text-slate-700">
                        <input type="checkbox" name="enabled" value="1" @checked($isActive)> Enable
                    </label>
                </div>
                <input type="text" name="credentials[api_key]" value="" placeholder="API Key / Client ID (leave blank if unused)" class="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
                <input type="password" name="credentials[secret_key]" value="" placeholder="Secret Key / Token (encrypted AES-256-GCM)" class="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
                <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Save {{ $name }} Credentials</button>
            </form>
        </div>
    @endforeach
</div>
@endsection
