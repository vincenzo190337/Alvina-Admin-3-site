@extends('layouts.admin')
@section('page_title', 'Customer Reviews')
@section('breadcrumbs', 'Customers / Reviews')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Product</th><th class="px-4 py-3">Rating</th><th class="px-4 py-3">Review</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($reviews as $rev)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $rev->customer?->name ?? $rev->reviewer_name }}</td>
                    <td class="px-4 py-3">{{ $rev->product?->name ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $rev->rating }}/5</td>
                    <td class="px-4 py-3 text-xs">{{ $rev->comment }}</td>
                    <td class="px-4 py-3">{{ $rev->status }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No reviews recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $reviews->links() }}
@endsection
