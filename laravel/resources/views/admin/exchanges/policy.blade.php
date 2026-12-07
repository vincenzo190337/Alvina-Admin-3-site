@extends('layouts.admin')
@section('page_title', 'Exchange Policy Rules')
@section('breadcrumbs', 'Exchanges / Policy')

@section('content')
<form method="POST" action="{{ route('admin.exchanges.policy.save') }}" class="alvina-card p-6 space-y-4 max-w-2xl">
    @csrf
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Exchange Window (leave blank unless configured)</label>
        <input type="text" name="exchange_window_days" value="{{ $exchange_window_days ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <label class="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="allow_size_exchange" value="1" @checked(!empty($allow_size_exchange))> Allow Size Exchange
    </label>
    <label class="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="require_unboxing_video" value="1" @checked(!empty($require_unboxing_video))> Require Unboxing Video Proof
    </label>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Policy Note</label>
        <textarea name="policy_note" rows="3" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ $policy_note ?? '' }}</textarea>
    </div>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Policy</button>
</form>
@endsection
