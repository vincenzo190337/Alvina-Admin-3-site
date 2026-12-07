@extends('layouts.admin')
@section('page_title', 'Customer Reviews Moderation')
@section('breadcrumbs', 'Website / Orders & Customers / Reviews')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Reviewer</th><th class="px-4 py-3">Rating</th><th class="px-4 py-3">Review</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Moderate</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($reviews as $review)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $review->product?->name ?? 'Storefront' }}</td>
                    <td class="px-4 py-3">{{ $review->reviewer_name }}</td>
                    <td class="px-4 py-3">{{ $review->rating }}/5</td>
                    <td class="px-4 py-3 text-xs max-w-xs">{{ $review->comment }}</td>
                    <td class="px-4 py-3">{{ $review->status }}</td>
                    <td class="px-4 py-3 text-right space-x-1">
                        <form method="POST" action="{{ route('admin.website.reviews.moderate', $review) }}" class="inline-flex gap-1">
                            @csrf
                            @method('PATCH')
                            <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                @foreach(['Approved','Pending','Rejected'] as $st)
                                    <option value="{{ $st }}" @selected($review->status === $st)>{{ $st }}</option>
                                @endforeach
                            </select>
                            <button type="submit" class="btn-alvina px-2 py-1 rounded text-xs font-semibold">Save</button>
                        </form>
                        <form method="POST" action="{{ route('admin.website.reviews.destroy', $review) }}" class="inline">
                            @csrf
                            @method('DELETE')
                            <button type="submit" class="px-2 py-1 rounded border border-rose-300 text-rose-700 text-xs">Delete</button>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No product reviews submitted yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $reviews->links() }}
@endsection
