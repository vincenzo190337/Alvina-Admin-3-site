@extends('layouts.admin')
@section('page_title', 'Skincare Categories')
@section('breadcrumbs', 'Skincare Division / Categories')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.products.categories.store') }}" class="alvina-card p-5 space-y-3 h-fit">
        @csrf
        <input type="hidden" name="division" value="Skincare">
        <h2 class="text-sm font-bold text-slate-900">Add Skincare Category</h2>
        <input type="text" name="name" required placeholder="Category Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <x-gallery-picker name="image_url" label="Category Image" />
        <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Save Category</button>
    </form>
    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Name</th><th class="px-4 py-3">Slug</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($categories as $c)
                    <tr><td class="px-4 py-3 font-medium">{{ $c->name }}</td><td class="px-4 py-3 text-xs text-slate-500">{{ $c->slug }}</td><td class="px-4 py-3">{{ $c->is_active ? 'Active' : 'Hidden' }}</td></tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No skincare categories yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
