@extends('layouts.admin')
@section('page_title', 'Store Inventory & Catalog Sync')
@section('breadcrumbs', 'Integrations / Store Sync')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" action="{{ route('admin.integrations.store-sync.rules') }}" class="alvina-card p-6 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Sync Rules</h2>
        <div class="space-y-3 text-sm">
            <label class="flex items-center gap-2"><input type="checkbox" name="sync_stock" value="1" @checked($syncState['sync_stock'] ?? true)> Sync Product Stock Automatically</label>
            <label class="flex items-center gap-2"><input type="checkbox" name="sync_prices" value="1" @checked($syncState['sync_prices'] ?? true)> Sync Selling & Discount Prices</label>
            <label class="flex items-center gap-2"><input type="checkbox" name="sync_collections" value="1" @checked($syncState['sync_collections'] ?? true)> Sync Website Collections</label>
        </div>
        <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Sync Rules</button>
    </form>

    <form method="POST" action="{{ route('admin.integrations.store-sync.run') }}" class="alvina-card p-6 space-y-4 h-fit">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Manual Sync Trigger</h2>
        <select name="scope" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="all">Full Catalog, Stock & Branches</option>
            <option value="inventory">Inventory Levels Only</option>
            <option value="catalog">Product Details Only</option>
        </select>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Execute Store Sync Now</button>
    </form>
</div>
@endsection
