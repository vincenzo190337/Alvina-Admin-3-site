@extends('layouts.admin')
@section('page_title', 'Newsletter & Direct Broadcast')
@section('breadcrumbs', 'Marketing / Newsletter')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.marketing.send') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Send Direct Message / Broadcast</h2>
        <select name="channel" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="sms">SMS</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
        </select>
        <input type="text" name="target" required placeholder="Phone or Email" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="title" placeholder="Subject / Title (for Email)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="message" rows="4" required placeholder="Campaign message content..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Dispatch Message</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Subscribers List</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Email</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Source</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($subscribers as $sub)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $sub->email }}</td>
                        <td class="px-4 py-3">{{ $sub->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $sub->source ?? 'Storefront' }}</td>
                        <td class="px-4 py-3">{{ $sub->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No subscribers yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $subscribers->links() }}</div>
    </div>
</div>
@endsection
