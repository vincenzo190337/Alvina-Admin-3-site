@extends('layouts.admin')
@section('page_title', 'Manual Order Template Settings')
@section('breadcrumbs', 'Orders / Manual Template')

@section('content')
<form method="POST" action="{{ route('admin.orders.manual-template.save') }}" class="alvina-card p-6 space-y-4 max-w-2xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Default Values for New Manual Orders</h2>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Default Source</label>
        <select name="default_source" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            @foreach(['Manual', 'Facebook', 'WhatsApp', 'Instagram'] as $src)
                <option value="{{ $src }}" @selected(($template['default_source'] ?? 'Manual') === $src)>{{ $src }}</option>
            @endforeach
        </select>
    </div>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Default Delivery Zone</label>
        <select name="default_zone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            @foreach(['Inside Dhaka', 'Sub-Dhaka', 'Outside Dhaka'] as $z)
                <option value="{{ $z }}" @selected(($template['default_zone'] ?? 'Inside Dhaka') === $z)>{{ $z }}</option>
            @endforeach
        </select>
    </div>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Default Order Note</label>
        <textarea name="default_note" rows="3" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ $template['default_note'] ?? '' }}</textarea>
    </div>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Template</button>
</form>
@endsection
