<div>
    @if($open)
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div class="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col">
                <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                    <div>
                        <h3 class="text-base font-semibold text-slate-900">Media Gallery</h3>
                        <p class="text-xs text-slate-500">Select an uploaded image or upload a new one directly</p>
                    </div>
                    <button type="button" wire:click="closeModal" class="text-slate-500 hover:text-slate-800 px-2 py-1 text-sm font-medium">Close</button>
                </div>

                <div class="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center gap-3">
                    <input
                        type="text"
                        wire:model.live.debounce.250ms="search"
                        placeholder="Search images by name..."
                        class="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]"
                    />
                    <label class="btn-alvina cursor-pointer px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2">
                        <span>Upload Image</span>
                        <input type="file" wire:model="uploadFile" accept="image/*" class="hidden">
                    </label>
                </div>

                <div class="p-5 overflow-y-auto flex-1">
                    @if($items->isEmpty())
                        <div class="text-center py-12 text-slate-500 text-sm">
                            No uploaded images in Media Gallery yet. Upload an image above to get started.
                        </div>
                    @else
                        <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                            @foreach($items as $item)
                                <button
                                    type="button"
                                    wire:click="selectImage('{{ $item->url }}', '{{ addslashes($item->original_file_name) }}')"
                                    class="group text-left border border-slate-200 rounded-lg overflow-hidden hover:border-[#A085AB] transition bg-white"
                                >
                                    <div class="aspect-square bg-slate-50 overflow-hidden">
                                        <img src="{{ $item->url }}" alt="{{ $item->original_file_name }}" class="w-full h-full object-cover group-hover:scale-105 transition">
                                    </div>
                                    <div class="p-2">
                                        <p class="text-xs font-medium text-slate-800 truncate">{{ $item->original_file_name }}</p>
                                        <p class="text-[11px] text-slate-400">{{ $item->created_at?->format('d M Y') }}</p>
                                    </div>
                                </button>
                            @endforeach
                        </div>
                    @endif
                </div>
            </div>
        </div>
    @endif
</div>
