@extends('layouts.admin')
@section('page_title', 'Website Collections')
@section('breadcrumbs', 'Website / Catalog & Collections / Collections')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.website.collections.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Collection</h2>
        <input type="text" name="title" required placeholder="Collection Title (e.g. Eid Festive Pret)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <x-gallery-picker name="banner_image_url" label="Collection Banner Image" />
        <textarea name="description" rows="2" placeholder="Description..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <input type="number" name="sort_order" value="0" placeholder="Sort Order" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Collection</button>
    </form>

    <div class="lg:col-span-2 alvina-card p-5 space-y-3">
        <h2 class="text-base font-semibold text-slate-900">Curated Collections</h2>
        @forelse($collections as $col)
            <div class="flex flex-wrap items-center justify-between gap-3 border border-slate-200 rounded-lg p-3">
                <div class="flex items-center gap-3">
                    @if($col->banner_image_url)
                        <img src="{{ $col->banner_image_url }}" alt="{{ $col->title }}" class="w-16 h-12 rounded object-cover border">
                    @endif
                    <div>
                        <div class="text-sm font-semibold text-slate-900">{{ $col->title }}</div>
                        <div class="text-xs text-slate-500">{{ $col->division }} &bull; Slug: {{ $col->slug }}</div>
                    </div>
                </div>
                <form method="POST" action="{{ route('admin.website.collections.destroy', $col) }}">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                </form>
            </div>
        @empty
            <p class="text-sm text-slate-400">No collections created yet.</p>
        @endforelse
        {{ $collections->links() }}
    </div>
</div>
@endsection
