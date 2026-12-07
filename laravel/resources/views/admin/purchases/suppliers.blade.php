@extends('layouts.admin')
@section('page_title', 'Suppliers Directory')
@section('breadcrumbs', 'Purchases / Suppliers')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.purchases.suppliers.store') }}" class="alvina-card p-5 space-y-3 h-fit">
        @csrf
        <h2 class="text-sm font-bold text-slate-900">Add Supplier</h2>
        <input type="text" name="name" required placeholder="Supplier Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" required placeholder="Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="address" placeholder="Address" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Save Supplier</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Supplier</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3 text-right">Ledger</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($suppliers as $s)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $s->name }}</td>
                        <td class="px-4 py-3">{{ $s->phone }}</td>
                        <td class="px-4 py-3 text-right"><a href="{{ route('admin.purchases.suppliers.ledger', $s) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">View Ledger</a></td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No suppliers added yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
{{ $suppliers->links() }}
@endsection
