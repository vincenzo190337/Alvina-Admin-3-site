@extends('layouts.admin')
@section('page_title', 'Integration Connections')
@section('breadcrumbs', 'Integrations / Connections')

@section('content')
@php
    $catalog = [
        ['key' => 'bkash', 'cat' => 'payment', 'name' => 'bKash Merchant API'],
        ['key' => 'nagad', 'cat' => 'payment', 'name' => 'Nagad Merchant API'],
        ['key' => 'sslcommerz', 'cat' => 'payment', 'name' => 'SSLCommerz Gateway'],
        ['key' => 'steadfast', 'cat' => 'courier', 'name' => 'Steadfast Courier'],
        ['key' => 'pathao', 'cat' => 'courier', 'name' => 'Pathao Courier'],
        ['key' => 'redx', 'cat' => 'courier', 'name' => 'RedX Courier'],
        ['key' => 'sms_bd', 'cat' => 'messaging', 'name' => 'Bangladesh SMS Gateway'],
        ['key' => 'whatsapp_cloud', 'cat' => 'messaging', 'name' => 'WhatsApp Cloud API'],
    ];
@endphp
<div class="grid grid-cols-1 md:grid-cols-2 gap-5">
    @foreach($catalog as $item)
        @php $prov = $providers[$item['key']] ?? null; @endphp
        <div class="alvina-card p-5 space-y-4">
            <div class="flex items-center justify-between">
                <div>
                    <h3 class="text-sm font-bold text-slate-900">{{ $item['name'] }}</h3>
                    <p class="text-xs text-slate-500">{{ ucfirst($item['cat']) }} &bull; {{ $prov?->last_status ?? 'Not Configured' }}</p>
                </div>
                <form method="POST" action="{{ route('admin.integrations.providers.test', $item['key']) }}">
                    @csrf
                    <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-50">Verify Config</button>
                </form>
            </div>

            <form method="POST" action="{{ route('admin.integrations.providers.save') }}" class="space-y-3 border-t border-slate-100 pt-3">
                @csrf
                <input type="hidden" name="provider_key" value="{{ $item['key'] }}">
                <input type="hidden" name="category" value="{{ $item['cat'] }}">
                <input type="hidden" name="display_name" value="{{ $item['name'] }}">
                <div class="grid grid-cols-2 gap-2">
                    <select name="mode" class="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white">
                        <option value="Live" @selected(($prov?->mode ?? 'Live') === 'Live')>Live</option>
                        <option value="Sandbox" @selected(($prov?->mode ?? '') === 'Sandbox')>Sandbox</option>
                    </select>
                    <label class="flex items-center gap-1.5 text-xs text-slate-700">
                        <input type="checkbox" name="enabled" value="1" @checked($prov?->enabled ?? false)> Enable Integration
                    </label>
                </div>
                <input type="text" name="credentials[api_key]" value="" placeholder="API Key / App Key (blank by default)" class="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
                <input type="password" name="credentials[api_secret]" value="" placeholder="Secret / Token (encrypted AES-256-GCM)" class="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
                <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Save Credentials</button>
            </form>
        </div>
    @endforeach
</div>
@endsection
