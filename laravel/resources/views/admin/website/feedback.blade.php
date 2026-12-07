@extends('layouts.admin')
@section('page_title', 'Customer Feedback & Inquiries')
@section('breadcrumbs', 'Website / Orders & Customers / Feedback')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2 alvina-card p-5 space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Customer Feedback</h2>
        @forelse($feedbackList as $fb)
            <div class="border border-slate-200 rounded-lg p-4 space-y-2">
                <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold text-slate-900">{{ $fb->customer?->name ?? 'Customer' }} &bull; Rating: {{ $fb->rating ?? '-' }}/5</span>
                    <span class="px-2 py-0.5 rounded bg-slate-100">{{ $fb->status }}</span>
                </div>
                <p class="text-sm text-slate-700">{{ $fb->comment }}</p>
                @if($fb->status !== 'Resolved')
                    <form method="POST" action="{{ route('admin.website.feedback.resolve', $fb) }}" class="flex gap-2">
                        @csrf
                        <input type="text" name="resolution_notes" placeholder="Resolution note..." class="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
                        <button type="submit" class="btn-alvina px-3 py-1.5 rounded-lg text-xs font-semibold">Mark Resolved</button>
                    </form>
                @endif
            </div>
        @empty
            <p class="text-sm text-slate-400">No customer feedback yet.</p>
        @endforelse
        {{ $feedbackList->links() }}
    </div>

    <div class="alvina-card p-5 space-y-3">
        <h2 class="text-base font-semibold text-slate-900">Recent Contact Inquiries</h2>
        @forelse($inquiries as $inq)
            <div class="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div class="font-semibold text-slate-900">{{ $inq->name }} ({{ $inq->phone ?? $inq->email }})</div>
                <div class="text-slate-600">{{ $inq->message }}</div>
            </div>
        @empty
            <p class="text-xs text-slate-400">No contact inquiries yet.</p>
        @endforelse
    </div>
</div>
@endsection
