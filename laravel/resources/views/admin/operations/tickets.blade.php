@extends('layouts.admin')
@section('page_title', 'Customer Support Tickets')
@section('breadcrumbs', 'Operations / Support Tickets')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.operations.tickets.store') }}" class="alvina-card p-5 space-y-4 h-fit">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Log Support Ticket</h2>
        <input type="text" name="customer_phone" placeholder="Customer Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="channel" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Web','Phone','Facebook','Instagram','WhatsApp'] as $ch)
                <option value="{{ $ch }}">{{ $ch }}</option>
            @endforeach
        </select>
        <input type="text" name="subject" required placeholder="Ticket Subject" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="message" rows="3" required placeholder="Issue summary..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Ticket</button>
    </form>

    <div class="lg:col-span-2 space-y-4">
        @forelse($tickets as $ticket)
            <div class="alvina-card p-5 space-y-3">
                <div class="flex items-center justify-between">
                    <div>
                        <div class="text-sm font-bold text-slate-900">{{ $ticket->ticket_no }} — {{ $ticket->subject }}</div>
                        <div class="text-xs text-slate-500">{{ $ticket->channel }} &bull; {{ $ticket->customer_phone ?? $ticket->customer?->phone ?? '-' }}</div>
                    </div>
                    <span class="px-2.5 py-0.5 rounded bg-slate-100 text-xs font-medium">{{ $ticket->status }}</span>
                </div>
                <form method="POST" action="{{ route('admin.operations.tickets.update', $ticket) }}" class="flex flex-wrap gap-2">
                    @csrf
                    @method('PATCH')
                    <input type="text" name="reply" placeholder="Add reply note..." class="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs">
                    <select name="status" class="border border-slate-300 rounded-lg px-2 py-1.5 text-xs bg-white">
                        @foreach(['Open','In Progress','Answered','Closed'] as $st)
                            <option value="{{ $st }}" @selected($ticket->status === $st)>{{ $st }}</option>
                        @endforeach
                    </select>
                    <button type="submit" class="btn-alvina px-4 py-1.5 rounded-lg text-xs font-semibold">Update</button>
                </form>
            </div>
        @empty
            <div class="alvina-card p-8 text-center text-sm text-slate-400">No support tickets logged yet.</div>
        @endforelse
        {{ $tickets->links() }}
    </div>
</div>
@endsection
