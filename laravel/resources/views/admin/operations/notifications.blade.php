@extends('layouts.admin')
@section('page_title', 'Notification Center')
@section('breadcrumbs', 'Operations / Notifications')

@section('content')
<div class="space-y-4">
    <div class="flex justify-end">
        <form method="POST" action="{{ route('admin.notifications.read-all') }}">
            @csrf
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Mark All Read</button>
        </form>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Channel</th><th class="px-4 py-3">Recipient</th><th class="px-4 py-3">Message</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($notifications as $notif)
                    <tr>
                        <td class="px-4 py-3 uppercase text-xs font-semibold">{{ $notif->channel }}</td>
                        <td class="px-4 py-3">{{ $notif->recipient }}</td>
                        <td class="px-4 py-3 text-xs max-w-md">{{ $notif->message }}</td>
                        <td class="px-4 py-3">{{ $notif->status }}</td>
                        <td class="px-4 py-3 text-right">
                            @if($notif->status !== 'Read')
                                <form method="POST" action="{{ route('admin.notifications.read', $notif) }}">
                                    @csrf
                                    <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold">Mark Read</button>
                                </form>
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No notifications dispatched yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $notifications->links() }}
</div>
@endsection
