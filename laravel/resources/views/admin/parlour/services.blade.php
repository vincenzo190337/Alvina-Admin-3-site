@extends('layouts.admin')
@section('page_title', 'Parlour Services Menu')
@section('breadcrumbs', 'Beauty Parlour / Services')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.parlour.services.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Parlour Service</h2>
        <input type="text" name="category_name" required placeholder="Category (Bridal, Hair, Facial, Mehndi)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="name_en" required placeholder="Service Name (English)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="name_bn" placeholder="Service Name (Bangla, optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-3">
            <input type="number" name="duration_minutes" value="60" min="10" required placeholder="Duration (min)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.01" name="price" required placeholder="Price (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <x-gallery-picker name="images[]" label="Service Image" />
        <label class="flex items-center gap-2 text-xs"><input type="checkbox" name="is_bridal" value="1"> Bridal / VIP Service</label>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Add Service</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Category</th><th class="px-4 py-3">Service</th><th class="px-4 py-3">Duration</th><th class="px-4 py-3">Price</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($services as $svc)
                    <tr>
                        <td class="px-4 py-3">{{ $svc->category_name }}</td>
                        <td class="px-4 py-3 font-medium">{{ $svc->name_en }}@if($svc->name_bn) <span class="text-xs text-slate-500">({{ $svc->name_bn }})</span>@endif</td>
                        <td class="px-4 py-3">{{ $svc->duration_minutes }} min</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $svc->price, 0) }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.parlour.services.destroy', $svc) }}">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No parlour services created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $services->links() }}</div>
    </div>
</div>
@endsection
