@extends('layouts.admin')
@section('page_title', 'Customer Notes & Feedback')
@section('breadcrumbs', 'Customers / Notes & Feedback')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.customers.notes.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Customer Note</h2>
        <select name="customer_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Select Customer</option>
            @foreach($customers as $cust)
                <option value="{{ $cust->id }}">{{ $cust->name }} ({{ $cust->phone }})</option>
            @endforeach
        </select>
        <textarea name="note" rows="3" required placeholder="Write note..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <label class="flex items-center gap-2 text-xs"><input type="checkbox" name="is_pinned" value="1"> Pin note</label>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Note</button>
    </form>

    <div class="lg:col-span-2 space-y-6">
        <div class="alvina-card p-5 space-y-3">
            <h2 class="text-base font-semibold text-slate-900">CRM Notes</h2>
            @forelse($notes as $note)
                <div class="border border-slate-200 rounded-lg p-3 text-xs">
                    <div class="font-semibold text-slate-900">{{ $note->customer?->name ?? 'Customer' }} &bull; by {{ $note->author_name }}</div>
                    <p class="text-slate-600 mt-1">{{ $note->note }}</p>
                </div>
            @empty
                <p class="text-sm text-slate-400">No CRM notes yet.</p>
            @endforelse
            {{ $notes->links() }}
        </div>

        <div class="alvina-card p-5 space-y-3">
            <h2 class="text-base font-semibold text-slate-900">Recent Customer Feedback</h2>
            @forelse($feedbackList as $fb)
                <div class="border border-slate-200 rounded-lg p-3 text-xs">
                    <div class="font-semibold">{{ $fb->customer?->name ?? 'Customer' }} ({{ $fb->rating ?? '-' }}/5) — {{ $fb->status }}</div>
                    <p class="text-slate-600 mt-1">{{ $fb->comment }}</p>
                </div>
            @empty
                <p class="text-sm text-slate-400">No customer feedback yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
