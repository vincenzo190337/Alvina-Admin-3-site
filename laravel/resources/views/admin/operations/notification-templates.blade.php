@extends('layouts.admin')
@section('page_title', 'SMS, WhatsApp & Email Templates')
@section('breadcrumbs', 'Operations / Notification Templates')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.notifications.templates.save') }}" class="alvina-card p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Save Notification Template</h2>
        <input type="text" name="code" required placeholder="Code (e.g. ORDER_CONFIRMED_SMS)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono uppercase">
        <input type="text" name="name" required placeholder="Template Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-2">
            <select name="channel" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="in_app">In-App</option>
            </select>
            <input type="text" name="event_key" required placeholder="Event Key (order.confirmed)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        </div>
        <input type="text" name="subject" placeholder="Email Subject (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="body_en" rows="3" required placeholder="English message body..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <textarea name="body_bn" rows="3" placeholder="Bangla message body (optional)..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Template</button>
    </form>

    <div class="lg:col-span-2 space-y-3">
        @forelse($templates as $tpl)
            <div class="alvina-card p-4 space-y-1">
                <div class="flex items-center justify-between">
                    <span class="text-sm font-bold text-slate-900">{{ $tpl->name }}</span>
                    <span class="px-2 py-0.5 rounded bg-slate-100 text-xs font-mono uppercase">{{ $tpl->channel }} &bull; {{ $tpl->code }}</span>
                </div>
                <p class="text-xs text-slate-600">{{ $tpl->body_en }}</p>
            </div>
        @empty
            <div class="alvina-card p-8 text-center text-sm text-slate-400">No notification templates created yet.</div>
        @endforelse
    </div>
</div>
@endsection
