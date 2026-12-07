@extends('layouts.admin')
@section('page_title', 'Flash Sales')
@section('breadcrumbs', 'Marketing / Flash Sales')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.marketing.flash-sales.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Schedule Flash Sale</h2>
        <input type="text" name="name" required placeholder="Flash Sale Title (e.g. Weekend Glow Drop)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="datetime-local" name="scheduled_at" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Flash Sale</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Title</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($flashSales as $fs)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $fs->code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $fs->name }}</td>
                        <td class="px-4 py-3">{{ $fs->division }}</td>
                        <td class="px-4 py-3">{{ $fs->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No flash sales scheduled yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
