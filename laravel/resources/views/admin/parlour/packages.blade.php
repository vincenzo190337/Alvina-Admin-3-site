@extends('layouts.admin')
@section('page_title', 'Parlour Packages & Bridal Combos')
@section('breadcrumbs', 'Beauty Parlour / Packages')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.parlour.packages.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Parlour Package</h2>
        <input type="text" name="name" required placeholder="Package Name (e.g. Royal Bridal Makeover)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-3">
            <input type="number" step="0.01" name="price" required placeholder="Regular Price (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.01" name="discount_price" placeholder="Offer Price (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <x-gallery-picker name="image_url" label="Package Cover Photo" />
        <textarea name="description" rows="3" placeholder="Included services & details..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Package</button>
    </form>

    <div class="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        @forelse($packages as $pkg)
            <div class="alvina-card overflow-hidden flex flex-col justify-between">
                @if($pkg->image_url)
                    <img src="{{ $pkg->image_url }}" alt="{{ $pkg->name }}" class="w-full h-40 object-cover">
                @endif
                <div class="p-4 space-y-2">
                    <div class="text-sm font-bold text-slate-900">{{ $pkg->name }}</div>
                    <div class="text-sm font-semibold text-[#A085AB]">
                        ৳{{ number_format((float) ($pkg->discount_price ?: $pkg->price), 0) }}
                        @if($pkg->discount_price)
                            <span class="text-xs text-slate-400 line-through ml-1">৳{{ number_format((float) $pkg->price, 0) }}</span>
                        @endif
                    </div>
                    <p class="text-xs text-slate-600">{{ $pkg->description }}</p>
                    <form method="POST" action="{{ route('admin.parlour.packages.destroy', $pkg) }}" class="pt-2">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                    </form>
                </div>
            </div>
        @empty
            <div class="md:col-span-2 alvina-card p-8 text-center text-sm text-slate-400">No parlour packages added yet.</div>
        @endforelse
    </div>
</div>
{{ $packages->links() }}
@endsection
