@extends('layouts.admin')
@section('page_title', 'Bundles & Attributes')
@section('breadcrumbs', 'Products / Bundles & Attributes')

@section('content')
<form method="POST" action="{{ route('admin.products.bundles.save') }}" class="alvina-card p-5 space-y-4 max-w-2xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Create Product Bundle</h2>
    <input type="text" name="name" required placeholder="Bundle Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <input type="number" name="bundle_price" required min="0" step="0.01" placeholder="Bundle Price (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-xs font-semibold">Save Bundle</button>
</form>

<div class="alvina-card p-5 space-y-2">
    <h3 class="text-sm font-bold text-slate-900">Saved Bundles ({{ count($bundles) }})</h3>
    @forelse($bundles as $b)
        <div class="border border-slate-200 rounded-lg p-3 flex justify-between text-sm">
            <span class="font-medium">{{ $b['name'] ?? 'Bundle' }}</span>
            <span class="font-bold text-[#A085AB]">৳{{ number_format((float) ($b['bundle_price'] ?? 0), 0) }}</span>
        </div>
    @empty
        <p class="text-sm text-slate-400">No bundles created yet.</p>
    @endforelse
</div>
@endsection
