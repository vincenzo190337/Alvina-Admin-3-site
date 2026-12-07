@extends('layouts.admin')
@section('page_title', 'Shop the Look')
@section('breadcrumbs', 'Website / Catalog & Collections / Shop the Look')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.website.lookbook.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Lookbook Card</h2>
        <input type="text" name="title" required placeholder="Look Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="Dress">Dress</option>
            <option value="Skincare">Skincare</option>
            <option value="Beauty Parlour">Beauty Parlour</option>
        </select>
        <x-gallery-picker name="image_url" label="Lookbook Photo" />
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tagged Products (Ctrl/Cmd + click for multiple)</label>
            <select name="product_ids[]" multiple size="5" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
                @foreach($products as $prod)
                    <option value="{{ $prod->id }}">{{ $prod->name }} (৳{{ number_format((float) $prod->selling_price, 0) }})</option>
                @endforeach
            </select>
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Look</button>
    </form>

    <div class="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        @forelse($looks as $look)
            <div class="alvina-card overflow-hidden flex flex-col justify-between">
                @if(!empty($look->config['image_url']))
                    <img src="{{ $look->config['image_url'] }}" alt="{{ $look->title }}" class="w-full h-44 object-cover">
                @endif
                <div class="p-4 flex items-center justify-between gap-2">
                    <div>
                        <div class="text-sm font-semibold text-slate-900">{{ $look->title }}</div>
                        <div class="text-xs text-slate-500">{{ $look->division }} &bull; {{ count($look->config['product_ids'] ?? []) }} linked items</div>
                    </div>
                    <form method="POST" action="{{ route('admin.website.lookbook.destroy', $look->id) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Remove</button>
                    </form>
                </div>
            </div>
        @empty
            <div class="md:col-span-2 alvina-card p-8 text-center text-sm text-slate-400">No Shop the Look cards yet.</div>
        @endforelse
    </div>
</div>
@endsection
