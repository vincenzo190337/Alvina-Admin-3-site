@extends('layouts.admin')
@section('page_title', 'Landing Page Redirects')
@section('breadcrumbs', 'Landing Pages / Redirects')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.redirects.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Redirect Rule</h2>
        <input type="text" name="from_slug" required placeholder="From Slug (e.g. old-promo)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        <input type="text" name="to_slug" required placeholder="To Slug (e.g. eid-sale)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        <select name="status_code" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="301">301 Permanent Redirect</option>
            <option value="302">302 Temporary Redirect</option>
        </select>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Redirect</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">From</th><th class="px-4 py-3">To</th><th class="px-4 py-3">Code</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($redirects as $rd)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">/{{ $rd->from_slug }}</td>
                        <td class="px-4 py-3 font-mono text-xs text-[#A085AB]">/{{ $rd->to_slug }}</td>
                        <td class="px-4 py-3">{{ $rd->status_code }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.landings.redirects.destroy', $rd) }}">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No redirects configured yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $redirects->links() }}</div>
    </div>
</div>
@endsection
