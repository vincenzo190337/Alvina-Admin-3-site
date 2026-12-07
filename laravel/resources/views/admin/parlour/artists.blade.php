@extends('layouts.admin')
@section('page_title', 'Makeup Artists & Specialists')
@section('breadcrumbs', 'Beauty Parlour / Artists')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.parlour.artists.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Parlour Artist</h2>
        <input type="text" name="name_en" required placeholder="Artist Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="specialty" placeholder="Specialty (Bridal, Hair, Skin Therapist)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="branch_name" value="Mohammadpur, Adabor, Dhaka-1207" placeholder="Branch" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <x-gallery-picker name="avatar_url" label="Artist Portrait" />
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Add Artist</button>
    </form>

    <div class="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        @forelse($artists as $artist)
            <div class="alvina-card p-4 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    @if($artist->avatar_url)
                        <img src="{{ $artist->avatar_url }}" alt="{{ $artist->name_en }}" class="w-12 h-12 rounded-full object-cover border">
                    @endif
                    <div>
                        <div class="text-sm font-bold text-slate-900">{{ $artist->name_en }}</div>
                        <div class="text-xs text-slate-500">{{ $artist->specialty ?? 'Senior Stylist' }} &bull; {{ $artist->branch_name ?? 'Dhaka' }}</div>
                    </div>
                </div>
                <form method="POST" action="{{ route('admin.parlour.artists.destroy', $artist) }}">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Remove</button>
                </form>
            </div>
        @empty
            <div class="md:col-span-2 alvina-card p-8 text-center text-sm text-slate-400">No artists added yet.</div>
        @endforelse
    </div>
</div>
{{ $artists->links() }}
@endsection
