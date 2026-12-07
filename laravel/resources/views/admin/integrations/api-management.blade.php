@extends('layouts.admin')
@section('page_title', 'API Keys & Webhooks')
@section('breadcrumbs', 'Integrations / API Management')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card p-5 space-y-4">
        <h2 class="text-base font-semibold text-slate-900">API v1 Bearer Keys</h2>
        <form method="POST" action="{{ route('admin.integrations.api-keys.store') }}" class="flex gap-2">
            @csrf
            <input type="text" name="name" required placeholder="Key Label (e.g. Mobile App)" class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Generate Key</button>
        </form>
        <div class="space-y-2">
            @forelse($apiKeys as $key)
                <div class="flex items-center justify-between border border-slate-200 rounded-lg p-3 text-xs">
                    <div>
                        <div class="font-semibold">{{ $key->name }}</div>
                        <div class="font-mono text-slate-500">{{ $key->key_prefix }}*** &bull; {{ $key->is_active ? 'Active' : 'Revoked' }}</div>
                    </div>
                    @if($key->is_active)
                        <form method="POST" action="{{ route('admin.integrations.api-keys.revoke', $key) }}">
                            @csrf
                            <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 font-semibold">Revoke</button>
                        </form>
                    @endif
                </div>
            @empty
                <p class="text-xs text-slate-400">No API keys created yet.</p>
            @endforelse
        </div>
    </div>

    <div class="alvina-card p-5 space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Outgoing Webhooks</h2>
        <form method="POST" action="{{ route('admin.integrations.webhooks.store') }}" class="space-y-2">
            @csrf
            <input type="text" name="event" required placeholder="Event (e.g. order.created)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
            <div class="flex gap-2">
                <input type="url" name="target_url" required placeholder="https://example.com/webhook" class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Add Hook</button>
            </div>
        </form>
        <div class="space-y-2">
            @forelse($webhooks as $hook)
                <div class="flex items-center justify-between border border-slate-200 rounded-lg p-3 text-xs">
                    <div>
                        <div class="font-mono font-semibold">{{ $hook->event }}</div>
                        <div class="text-slate-500 truncate max-w-xs">{{ $hook->target_url }}</div>
                    </div>
                    <form method="POST" action="{{ route('admin.integrations.webhooks.test', $hook->id) }}">
                        @csrf
                        <button type="submit" class="px-3 py-1 rounded border border-slate-300 font-semibold">Test</button>
                    </form>
                </div>
            @empty
                <p class="text-xs text-slate-400">No webhooks configured yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
