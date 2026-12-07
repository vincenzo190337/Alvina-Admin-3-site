@extends('layouts.admin')
@section('page_title', 'Parlour Time Slots & Calendar')
@section('breadcrumbs', 'Beauty Parlour / Calendar')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.parlour.slots.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Open Parlour Slot</h2>
        <select name="artist_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Any Available Artist</option>
            @foreach($artists as $artist)
                <option value="{{ $artist->id }}">{{ $artist->name_en }}</option>
            @endforeach
        </select>
        <input type="date" name="slot_date" value="{{ now()->toDateString() }}" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-2">
            <input type="text" name="start_time" value="11:00" required placeholder="Start" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="end_time" value="12:30" required placeholder="End" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <input type="number" name="capacity" value="2" min="1" max="20" required placeholder="Capacity" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Add Time Slot</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Date</th><th class="px-4 py-3">Time Window</th><th class="px-4 py-3">Artist</th><th class="px-4 py-3">Capacity</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($slots as $slot)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $slot->slot_date }}</td>
                        <td class="px-4 py-3">{{ $slot->start_time }} – {{ $slot->end_time }}</td>
                        <td class="px-4 py-3">{{ $slot->artist?->name_en ?? 'Any Artist' }}</td>
                        <td class="px-4 py-3">{{ $slot->capacity }}</td>
                        <td class="px-4 py-3">{{ $slot->is_blocked ? 'Blocked' : 'Open' }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.parlour.slots.toggle-block', $slot) }}">
                                @csrf
                                <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold">{{ $slot->is_blocked ? 'Unblock' : 'Block' }}</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No upcoming time slots scheduled.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $slots->links() }}</div>
    </div>
</div>
@endsection
