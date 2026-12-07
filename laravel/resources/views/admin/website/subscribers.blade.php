@extends('layouts.admin')
@section('page_title', 'Newsletter Subscribers')
@section('breadcrumbs', 'Website / Settings & Channels / Subscribers')

@section('content')
<div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <form method="POST" action="{{ route('admin.website.subscribers.store') }}" class="flex flex-wrap items-center gap-2">
            @csrf
            <input type="email" name="email" required placeholder="subscriber@example.com" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="name" placeholder="Name (optional)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Add Subscriber</button>
        </form>
        <a href="{{ route('admin.website.subscribers.export') }}" class="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50">Export CSV</a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Email</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Source</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($subscribers as $sub)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $sub->email }}</td>
                        <td class="px-4 py-3">{{ $sub->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $sub->source ?? 'Storefront' }}</td>
                        <td class="px-4 py-3">{{ $sub->status }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.website.subscribers.destroy', $sub->email) }}">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Remove</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No subscribers yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $subscribers->links() }}
</div>
@endsection
