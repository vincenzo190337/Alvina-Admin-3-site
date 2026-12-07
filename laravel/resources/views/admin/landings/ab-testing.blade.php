@extends('layouts.admin')
@section('page_title', 'Landing Page A/B Testing')
@section('breadcrumbs', 'Landing Pages / A/B Testing')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.ab-testing.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Start A/B Split Test</h2>
        <input type="text" name="name" required placeholder="Experiment Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="page_a_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Variant A Page</option>
            @foreach($pages as $p)
                <option value="{{ $p->id }}">{{ $p->name }}</option>
            @endforeach
        </select>
        <select name="page_b_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Variant B Page</option>
            @foreach($pages as $p)
                <option value="{{ $p->id }}">{{ $p->name }}</option>
            @endforeach
        </select>
        <input type="number" name="traffic_split_a_pct" value="50" min="10" max="90" required placeholder="Variant A Traffic %" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Launch Experiment</button>
    </form>

    <div class="lg:col-span-2 space-y-3">
        @forelse($experiments as $exp)
            <div class="alvina-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div class="text-sm font-bold text-slate-900">{{ $exp->name }} ({{ $exp->status }})</div>
                    <div class="text-xs text-slate-500">A: {{ $exp->pageA?->name }} ({{ $exp->traffic_split_a_pct }}%) vs B: {{ $exp->pageB?->name }}</div>
                    @if($exp->winner_variant)
                        <div class="text-xs font-semibold text-emerald-600 mt-1">Winner: Variant {{ $exp->winner_variant }}</div>
                    @endif
                </div>
                @if($exp->status !== 'Completed')
                    <form method="POST" action="{{ route('admin.landings.ab-testing.winner', $exp) }}" class="flex gap-2">
                        @csrf
                        <button type="submit" name="winner_variant" value="A" class="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold">Pick A</button>
                        <button type="submit" name="winner_variant" value="B" class="btn-alvina px-3 py-1.5 rounded text-xs font-semibold">Pick B</button>
                    </form>
                @endif
            </div>
        @empty
            <div class="alvina-card p-8 text-center text-sm text-slate-400">No A/B experiments configured yet.</div>
        @endforelse
    </div>
</div>
@endsection
