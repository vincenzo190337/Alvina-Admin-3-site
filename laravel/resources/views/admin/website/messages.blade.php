@extends('layouts.admin')
@section('page_title', 'Website Messages & Support Inbox')
@section('breadcrumbs', 'Website / Orders & Customers / Messages')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2 space-y-4">
        @forelse($tickets as $ticket)
            <div class="alvina-card p-5 space-y-3">
                <div class="flex items-center justify-between">
                    <div>
                        <h3 class="text-sm font-semibold text-slate-900">{{ $ticket->subject ?? 'Support Thread #' . $ticket->id }}</h3>
                        <p class="text-xs text-slate-500">{{ $ticket->customer?->name ?? 'Guest' }} ({{ $ticket->customer?->phone ?? '-' }})</p>
                    </div>
                    <span class="px-2 py-0.5 rounded bg-slate-100 text-xs font-medium">{{ $ticket->status }}</span>
                </div>
                <div class="space-y-1.5 bg-slate-50 rounded-lg p-3 max-h-48 overflow-y-auto text-xs">
                    @foreach((array) ($ticket->messages ?? []) as $msg)
                        <div><span class="font-semibold">{{ $msg['sender'] ?? 'User' }}:</span> {{ $msg['text'] ?? '' }}</div>
                    @endforeach
                </div>
                <form method="POST" action="{{ route('admin.website.messages.reply', $ticket) }}" class="flex gap-2">
                    @csrf
                    <input type="text" name="reply" required placeholder="Type admin reply..." class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Reply</button>
                </form>
            </div>
        @empty
            <div class="alvina-card p-8 text-center text-sm text-slate-400">No support conversations yet.</div>
        @endforelse
        {{ $tickets->links() }}
    </div>

    <div class="alvina-card p-5 space-y-3">
        <h3 class="text-sm font-semibold text-slate-900">Website Contact Submissions</h3>
        @forelse($inquiries as $inq)
            <div class="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div class="font-semibold">{{ $inq->name }}</div>
                <div class="text-slate-500">{{ $inq->email }} &bull; {{ $inq->phone }}</div>
                <p class="text-slate-700">{{ $inq->message }}</p>
            </div>
        @empty
            <p class="text-xs text-slate-400">No contact inquiries.</p>
        @endforelse
    </div>
</div>
@endsection
