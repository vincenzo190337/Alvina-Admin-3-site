@extends('layouts.admin')
@section('page_title', 'Before & After Makeover Gallery')
@section('breadcrumbs', 'Beauty Parlour / Before & After Gallery')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.parlour.gallery.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Upload Makeover Transformation</h2>
        <input type="text" name="title" required placeholder="Title (e.g. Signature Bridal Look)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <x-gallery-picker name="before_image_url" label="Before Image" />
        <x-gallery-picker name="after_image_url" label="After Image" />
        <textarea name="notes" rows="2" placeholder="Products / technique notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Transformation</button>
    </form>

    <div class="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        @forelse($gallery as $item)
            <div class="alvina-card p-4 space-y-2">
                <div class="text-sm font-bold text-slate-900">{{ $item->title }}</div>
                <div class="grid grid-cols-2 gap-2">
                    <div><div class="text-[10px] uppercase text-slate-400 mb-1">Before</div><img src="{{ $item->before_image_url }}" alt="Before" class="w-full h-32 object-cover rounded border"></div>
                    <div><div class="text-[10px] uppercase text-[#A085AB] mb-1">After</div><img src="{{ $item->after_image_url }}" alt="After" class="w-full h-32 object-cover rounded border"></div>
                </div>
                @if($item->notes)
                    <p class="text-xs text-slate-600">{{ $item->notes }}</p>
                @endif
            </div>
        @empty
            <div class="md:col-span-2 alvina-card p-8 text-center text-sm text-slate-400">No Before & After transformations uploaded yet.</div>
        @endforelse
    </div>
</div>
{{ $gallery->links() }}
@endsection
