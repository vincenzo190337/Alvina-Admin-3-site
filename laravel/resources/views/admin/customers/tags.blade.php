@extends('layouts.admin')
@section('page_title', 'Customer Tags')
@section('breadcrumbs', 'Customers / Tags')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.customers.tags.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Customer Tag</h2>
        <input type="text" name="name" required placeholder="Tag Name (e.g. Wholesale, Bridal, Sensitive Skin)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="flex items-center gap-3">
            <label class="text-xs font-semibold text-slate-700">Badge Color</label>
            <input type="color" name="color" value="#A085AB" class="h-9 w-16 rounded border border-slate-300">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Tag</button>
    </form>

    <div class="lg:col-span-2 alvina-card p-5">
        <h2 class="text-base font-semibold text-slate-900 mb-3">Existing Tags</h2>
        <div class="flex flex-wrap gap-3">
            @forelse($tags as $tag)
                <div class="inline-flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold">
                    <span class="w-3 h-3 rounded-full" style="background: {{ $tag->color ?? '#A085AB' }}"></span>
                    <span>{{ $tag->name }}</span>
                    <form method="POST" action="{{ route('admin.customers.tags.destroy', $tag) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="text-rose-600 hover:underline ml-1">&times;</button>
                    </form>
                </div>
            @empty
                <p class="text-sm text-slate-400">No tags created yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
