@extends('layouts.admin')

@section('title', 'Services — Beauty Parlour')
@section('page_title', 'Beauty Parlour Services')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Services</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach(['services' => 'Services List', 'add' => 'Add / Publish Service', 'categories' => 'Categories', 'addons' => 'Add-on Services', 'combos' => 'Combo Services', 'settings' => 'Service Settings'] as $k => $lbl)
        <a href="{{ route('admin.parlour.services', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'services') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'services') === 'categories')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Add Service Category</h3>
            <form method="POST" action="{{ route('admin.parlour.categories.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="name_en" required placeholder="Category Name (e.g. Bridal Makeup)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <textarea name="description_en" rows="2" placeholder="Description..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <input type="number" name="sort_order" value="0" placeholder="Display Order" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Add Category</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Service Categories</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Order</th><th>Category</th><th>Status</th><th class="text-right">Action</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @foreach($categories as $cat)
                        <tr>
                            <td class="py-2 tabular-nums">{{ $cat->sort_order }}</td>
                            <td class="py-2 font-semibold">{{ $cat->name_en }}</td>
                            <td class="py-2">{{ $cat->is_active ? 'Active' : 'Inactive' }}</td>
                            <td class="py-2 text-right space-x-1">
                                <form method="POST" action="{{ route('admin.parlour.categories.toggle', $cat) }}" class="inline">@csrf @method('PATCH')<button class="px-2 py-1 rounded border border-slate-200">{{ $cat->is_active ? 'Deactivate' : 'Activate' }}</button></form>
                                <form method="POST" action="{{ route('admin.parlour.categories.destroy', $cat) }}" class="inline">@csrf @method('DELETE')<button class="px-2 py-1 rounded border border-red-200 text-red-700">Delete</button></form>
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'services') === 'add')
    <div class="alvina-card p-5 max-w-3xl">
        <h3 class="text-sm font-bold mb-3">Add Beauty Parlour Service</h3>
        <form method="POST" action="{{ route('admin.parlour.services.store') }}" class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            @csrf
            <input type="text" name="name_en" required placeholder="Service Name *" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="text" name="service_code" placeholder="Service Code (Auto if blank)" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="text" name="category_name" required placeholder="Category Name *" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="number" name="duration_minutes" required value="60" min="10" placeholder="Duration (min)" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="number" step="0.01" name="price" required placeholder="Offer / Selling Price *" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="number" step="0.01" name="original_price" placeholder="Regular Price (Optional)" class="rounded-lg border border-slate-200 px-3 py-2">
            <input type="number" name="buffer_minutes" value="15" min="0" placeholder="Buffer Time (min)" class="rounded-lg border border-slate-200 px-3 py-2">
            <select name="publication_status" class="rounded-lg border border-slate-200 px-3 py-2">
                <option value="Published">Published (Available Online)</option>
                <option value="Draft">Draft (Hidden Online)</option>
            </select>
            <textarea name="short_desc_en" rows="2" placeholder="Service instructions & description..." class="md:col-span-2 rounded-lg border border-slate-200 px-3 py-2"></textarea>
            <div class="md:col-span-2 flex gap-2">
                <button type="submit" name="save_mode" value="draft" class="px-4 py-2 rounded-lg border border-slate-300 font-semibold">Save Draft</button>
                <button type="submit" name="save_mode" value="publish" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Save &amp; Publish</button>
            </div>
        </form>
    </div>

@elseif(($tab ?? 'services') === 'addons')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Create Add-on Service</h3>
            <form method="POST" action="{{ route('admin.parlour.addons.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="name_en" required placeholder="Add-on Name" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="number" step="0.01" name="price" required placeholder="Additional Price (৳)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="number" name="duration_minutes" value="15" required placeholder="Additional Duration (min)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Add-on</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Add-on Services List</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Add-on</th><th>Duration</th><th>Price</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @foreach($addons as $ad)
                        <tr>
                            <td class="py-2 font-semibold">{{ $ad->name_en }}</td>
                            <td class="py-2 tabular-nums">+{{ $ad->duration_minutes }} min</td>
                            <td class="py-2 tabular-nums">৳{{ number_format($ad->price, 0) }}</td>
                            <td class="py-2">{{ $ad->is_active ? 'Active' : 'Inactive' }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'services') === 'combos')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Create Combo Service</h3>
            <form method="POST" action="{{ route('admin.parlour.combos.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="combo_name" required placeholder="Combo Name (e.g. Glow Ritual Duo)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <label class="block font-semibold">Select Included Services (2+)</label>
                <select name="included_service_ids[]" multiple required class="w-full h-32 rounded-lg border border-slate-200 p-2">
                    @foreach($services as $srv)<option value="{{ $srv->id }}">{{ $srv->name_en }} (৳{{ $srv->price }})</option>@endforeach
                </select>
                <input type="number" step="0.01" name="combo_price" required placeholder="Combo Price (৳)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="date" name="valid_until" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Combo</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Active Combo Bundles</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Combo</th><th>Duration</th><th>Individual Total</th><th>Combo Price</th><th>Savings</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($combos as $cb)
                        <tr>
                            <td class="py-2 font-semibold">{{ $cb->combo_name }}</td>
                            <td class="py-2 tabular-nums">{{ $cb->total_duration_minutes }}m</td>
                            <td class="py-2 tabular-nums">৳{{ number_format($cb->individual_total_price, 0) }}</td>
                            <td class="py-2 font-bold tabular-nums">৳{{ number_format($cb->combo_price, 0) }}</td>
                            <td class="py-2 text-emerald-700 tabular-nums">৳{{ number_format($cb->discount_amount, 0) }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="py-6 text-center text-slate-400">No combo bundles created yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'services') === 'settings')
    <div class="alvina-card p-5 max-w-2xl text-xs space-y-3">
        <h3 class="text-sm font-bold">Default Service &amp; Booking Policies</h3>
        <form method="POST" action="{{ route('admin.parlour.settings.save') }}" class="grid grid-cols-2 gap-3">
            @csrf
            <label class="space-y-1"><span>Default Slot Duration (min)</span><input type="number" name="bookingPolicy[slotDurationMinutes]" value="{{ $serviceSettings['bookingPolicy']['slotDurationMinutes'] ?? 30 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2"></label>
            <label class="space-y-1"><span>Default Buffer Time (min)</span><input type="number" name="bookingPolicy[bufferTimeMinutes]" value="{{ $serviceSettings['bookingPolicy']['bufferTimeMinutes'] ?? 15 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2"></label>
            <div class="col-span-2"><button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Service Settings</button></div>
        </form>
    </div>

@else
    <div class="alvina-card p-4 overflow-x-auto">
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Service</th><th>Category</th><th>Duration</th><th>Price</th><th>Publication</th><th class="text-right">Action</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @foreach($services as $srv)
                    <tr>
                        <td class="py-2 font-mono text-[11px]">{{ $srv->service_code ?: ('SRV-' . $srv->id) }}</td>
                        <td class="py-2 font-semibold">{{ $srv->name_en }}</td>
                        <td class="py-2">{{ $srv->category_name }}</td>
                        <td class="py-2 tabular-nums">{{ $srv->duration_minutes }} min</td>
                        <td class="py-2 tabular-nums font-bold">৳{{ number_format($srv->price, 0) }}</td>
                        <td class="py-2">{{ $srv->publication_status ?: ($srv->is_active ? 'Published' : 'Draft') }}</td>
                        <td class="py-2 text-right">
                            <form method="POST" action="{{ route('admin.parlour.services.destroy', $srv) }}" class="inline">@csrf @method('DELETE')<button class="px-2 py-1 rounded border border-red-200 text-red-700">Archive</button></form>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
        <div class="mt-4">{{ $services->links() }}</div>
    </div>
@endif
@endsection
