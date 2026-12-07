@extends('layouts.admin')

@section('page_title', 'Landing Pages')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.store') }}" class="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create / Update Landing Page</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" name="name" required placeholder="Page Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="slug" placeholder="URL Slug (e.g. eid-lawn)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="page_category" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
                <option value="Beauty Parlour">Beauty Parlour</option>
            </select>
            <select name="status" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
            </select>
        </div>
        <input type="text" name="page_title" placeholder="Hero Headline" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="description" rows="2" placeholder="Page Description" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <x-gallery-picker name="thumbnail" label="Hero / Thumbnail Image" />
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-medium">Save Landing Page</button>
    </form>

    <form method="POST" action="{{ route('admin.landings.redirects.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">URL Redirects</h2>
        <input type="text" name="from_slug" required placeholder="From Slug" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="to_slug" required placeholder="To Slug" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="status_code" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="301">301 Permanent</option>
            <option value="302">302 Temporary</option>
        </select>
        <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-sm font-medium">Save Redirect</button>
    </form>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Page</th><th class="px-4 py-3">Slug</th><th class="px-4 py-3">Category</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Preview</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($pages as $page)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $page->name }}</td>
                    <td class="px-4 py-3 text-slate-500">/p/{{ $page->slug }}</td>
                    <td class="px-4 py-3">{{ $page->page_category }}</td>
                    <td class="px-4 py-3">{{ $page->status }}</td>
                    <td class="px-4 py-3 text-right">
                        <a href="{{ route('storefront.landing', $page->slug) }}{{ $page->status !== 'Published' ? '?preview_token=' . $page->draft_preview_token : '' }}" target="_blank" class="text-xs font-medium text-[#A085AB] hover:underline">Open</a>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No landing pages created yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
