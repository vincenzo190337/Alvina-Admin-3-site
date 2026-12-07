@extends('layouts.admin')

@section('page_title', 'Media Gallery')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
    <form method="GET" class="flex gap-2 flex-1 min-w-[220px]">
        <input type="text" name="search" value="{{ request('search') }}" placeholder="Search uploaded images by name..." class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Search</button>
    </form>

    <form method="POST" action="{{ route('admin.media.upload') }}" enctype="multipart/form-data" class="flex items-center gap-2">
        @csrf
        <input type="file" name="file" accept="image/*" required class="text-sm text-slate-600">
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Upload Image</button>
    </form>
</div>

<div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
    @forelse($media as $item)
        <div class="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div class="aspect-square bg-slate-50">
                <img src="{{ $item->url }}" alt="{{ $item->original_file_name }}" class="w-full h-full object-cover">
            </div>
            <div class="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                    <p class="text-xs font-medium text-slate-900 truncate">{{ $item->original_file_name }}</p>
                    <p class="text-[11px] text-slate-400">{{ $item->created_at?->format('d M Y') }}</p>
                </div>
                <form method="POST" action="{{ route('admin.media.destroy', $item) }}">
                    @csrf @method('DELETE')
                    <button type="submit" class="text-xs text-red-600 hover:underline">Delete</button>
                </form>
            </div>
        </div>
    @empty
        <div class="col-span-full bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            No images uploaded yet. Only real uploaded images appear in Media Gallery.
        </div>
    @endforelse
</div>
{{ $media->links() }}
@endsection
