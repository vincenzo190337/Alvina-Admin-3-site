@extends('layouts.admin')

@section('page_title', 'Customer Reviews')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Rating</th><th class="px-4 py-3">Comment</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($reviews as $review)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $review->product?->name ?? '—' }}</td>
                    <td class="px-4 py-3">{{ $review->customer_name }}</td>
                    <td class="px-4 py-3">{{ $review->rating }} / 5</td>
                    <td class="px-4 py-3 max-w-md">{{ $review->comment }}</td>
                    <td class="px-4 py-3">
                        <form method="POST" action="{{ route('admin.products.reviews.moderate', $review) }}" class="flex gap-2">
                            @csrf @method('PATCH')
                            <select name="status" onchange="this.form.submit()" class="border border-slate-300 rounded px-2 py-1 text-xs">
                                @foreach(['Pending','Approved','Rejected'] as $st)
                                    <option value="{{ $st }}" @selected($review->status === $st)>{{ $st }}</option>
                                @endforeach
                            </select>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No reviews yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
