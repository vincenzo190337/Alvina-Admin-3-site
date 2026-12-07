@extends('layouts.admin')
@section('page_title', 'Landing Page Templates')
@section('breadcrumbs', 'Landing Pages / Templates')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.templates.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Save Reusable Template</h2>
        <input type="text" name="name" required placeholder="Template Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="category" value="Dress" required placeholder="Category (Dress, Skincare, Parlour)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <x-gallery-picker name="thumbnail" label="Template Preview Image" />
        <textarea name="blocks_json" rows="4" placeholder="[]" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono">[]</textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Template</button>
    </form>

    <div class="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
        @forelse($templates as $tpl)
            <div class="alvina-card overflow-hidden flex flex-col justify-between">
                @if($tpl->thumbnail)
                    <img src="{{ $tpl->thumbnail }}" alt="{{ $tpl->name }}" class="w-full h-36 object-cover">
                @endif
                <div class="p-4 flex items-center justify-between">
                    <div><div class="text-sm font-bold">{{ $tpl->name }}</div><div class="text-xs text-slate-500">{{ $tpl->category }}</div></div>
                    <form method="POST" action="{{ route('admin.landings.templates.destroy', $tpl) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                    </form>
                </div>
            </div>
        @empty
            <div class="md:col-span-2 alvina-card p-8 text-center text-sm text-slate-400">No landing templates saved yet.</div>
        @endforelse
    </div>
</div>
{{ $templates->links() }}
@endsection
