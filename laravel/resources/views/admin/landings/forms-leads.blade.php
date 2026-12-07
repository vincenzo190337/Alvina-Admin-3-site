@extends('layouts.admin')
@section('page_title', 'Landing Forms & Leads')
@section('breadcrumbs', 'Landing Pages / Forms & Leads')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.forms.store') }}" class="alvina-card p-5 space-y-4 h-fit">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Lead Form</h2>
        <input type="text" name="name" required placeholder="Form Name (e.g. Bridal Callback Form)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="fields_json" rows="4" placeholder='[{"name":"phone","required":true}]' class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono">[]</textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Form</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Captured Leads</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Page</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Update</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($leads as $lead)
                    <tr>
                        <td class="px-4 py-3">{{ $lead->landingPage?->name ?? '-' }}</td>
                        <td class="px-4 py-3 font-medium">{{ $lead->customer_name ?? $lead->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $lead->customer_phone ?? $lead->phone ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $lead->status }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.landings.leads.status', $lead) }}" class="inline-flex gap-1">
                                @csrf
                                @method('PATCH')
                                <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                    @foreach(['New','Contacted','Converted','Closed'] as $st)
                                        <option value="{{ $st }}" @selected($lead->status === $st)>{{ $st }}</option>
                                    @endforeach
                                </select>
                                <button type="submit" class="btn-alvina px-2 py-1 rounded text-xs font-semibold">Save</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No leads captured yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $leads->links() }}</div>
    </div>
</div>
@endsection
