@extends('layouts.admin')
@section('page_title', 'Warehouses & Branch Locations')
@section('breadcrumbs', 'Inventory / Branches')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.inventory.branches.store') }}" class="alvina-card p-5 space-y-3 h-fit">
        @csrf
        <h2 class="text-sm font-bold text-slate-900">Add Branch / Warehouse</h2>
        <input type="text" name="code" required placeholder="Code (e.g. DHK-MAIN)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="name" required placeholder="Branch / Warehouse Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="type" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="Warehouse">Warehouse</option>
            <option value="Showroom">Showroom</option>
            <option value="Parlour">Parlour</option>
        </select>
        <input type="text" name="address" placeholder="Address" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" placeholder="Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Add Location</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Address</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($stores as $s)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $s->code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $s->name }}</td>
                        <td class="px-4 py-3">{{ $s->type }}</td>
                        <td class="px-4 py-3 text-xs text-slate-600">{{ $s->address }}</td>
                        <td class="px-4 py-3">{{ $s->is_active ? 'Active' : 'Inactive' }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No branches configured yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
