@extends('layouts.admin')
@section('page_title', 'Beauty Parlour Client Reviews')
@section('breadcrumbs', 'Beauty Parlour / Reviews')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Client</th><th class="px-4 py-3">Rating</th><th class="px-4 py-3">Feedback</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Moderate</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($reviews as $rev)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $rev->reviewer_name }}</td>
                    <td class="px-4 py-3">{{ $rev->rating }}/5</td>
                    <td class="px-4 py-3 text-xs">{{ $rev->comment }}</td>
                    <td class="px-4 py-3">{{ $rev->status }}</td>
                    <td class="px-4 py-3 text-right">
                        <form method="POST" action="{{ route('admin.parlour.reviews.moderate', $rev) }}" class="inline-flex gap-1">
                            @csrf
                            @method('PATCH')
                            <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                @foreach(['Approved','Pending','Rejected'] as $st)
                                    <option value="{{ $st }}" @selected($rev->status === $st)>{{ $st }}</option>
                                @endforeach
                            </select>
                            <button type="submit" class="btn-alvina px-2.5 py-1 rounded text-xs font-semibold">Save</button>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No parlour reviews yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $reviews->links() }}
@endsection
