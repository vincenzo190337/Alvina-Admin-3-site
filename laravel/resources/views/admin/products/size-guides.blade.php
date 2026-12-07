@extends('layouts.admin')
@section('page_title', 'Size Guides')
@section('breadcrumbs', 'Products / Size Guides')

@section('content')
<form method="POST" action="{{ route('admin.products.size-guides.save') }}" class="alvina-card p-5 space-y-4 max-w-2xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Add Size Guide Chart</h2>
    <input type="text" name="title" required placeholder="Size Guide Title (e.g. Kurti / Gown Size Chart)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <textarea name="measurements" rows="4" required placeholder="S: Bust 36, Length 42&#10;M: Bust 38, Length 43&#10;L: Bust 40, Length 44" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-xs font-semibold">Save Size Guide</button>
</form>

<div class="alvina-card p-5 space-y-3">
    <h3 class="text-sm font-bold text-slate-900">Saved Size Guides</h3>
    @forelse($guides as $g)
        <div class="border border-slate-200 rounded-lg p-3 text-sm">
            <p class="font-semibold">{{ $g['title'] ?? 'Size Guide' }}</p>
            <p class="text-xs text-slate-600 whitespace-pre-line mt-1">{{ $g['measurements'] ?? '' }}</p>
        </div>
    @empty
        <p class="text-sm text-slate-400">No size guides saved yet.</p>
    @endforelse
</div>
@endsection
