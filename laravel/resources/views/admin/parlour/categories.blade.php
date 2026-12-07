@extends('layouts.admin')
@section('page_title', 'Parlour Service Categories')
@section('breadcrumbs', 'Beauty Parlour / Categories')

@section('content')
<div class="alvina-card overflow-x-auto max-w-2xl">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Category Name</th><th class="px-4 py-3 text-right">Services Count</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($categories as $cat)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $cat->category_name }}</td>
                    <td class="px-4 py-3 text-right font-semibold">{{ $cat->service_count }}</td>
                </tr>
            @empty
                <tr><td colspan="2" class="px-4 py-8 text-center text-slate-400">No parlour service categories yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
