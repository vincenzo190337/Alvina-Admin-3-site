@props([
    'name',
    'id' => null,
    'label' => 'Image',
    'value' => '',
])

@php
    $fieldId = $id ?? ('img_' . preg_replace('/[^a-zA-Z0-9_]/', '_', $name) . '_' . substr(md5($name . uniqid('', true)), 0, 6));
@endphp

<div class="space-y-2">
    <label for="{{ $fieldId }}" class="block text-xs font-medium text-slate-700">{{ $label }}</label>
    <div class="flex flex-wrap items-center gap-2">
        <input
            type="text"
            id="{{ $fieldId }}"
            name="{{ $name }}"
            value="{{ $value }}"
            placeholder="Paste image URL or choose from Gallery..."
            oninput="
                var wrap = document.getElementById('{{ $fieldId }}_preview_wrap');
                var img = document.getElementById('{{ $fieldId }}_preview_img');
                if (this.value.trim()) { img.src = this.value.trim(); wrap.classList.remove('hidden'); }
                else { img.src = ''; wrap.classList.add('hidden'); }
            "
            class="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]"
        />
        <button
            type="button"
            onclick="window.alvinaOpenGallery('{{ $fieldId }}')"
            class="btn-alvina px-3.5 py-2 rounded-lg text-xs font-medium shrink-0"
        >
            Choose from Gallery
        </button>
    </div>

    <div id="{{ $fieldId }}_preview_wrap" class="{{ empty($value) ? 'hidden' : '' }} flex items-center gap-3 p-2 border border-slate-200 rounded-lg bg-slate-50 w-fit">
        <img id="{{ $fieldId }}_preview_img" src="{{ $value }}" alt="{{ $label }}" class="w-12 h-12 rounded object-cover border border-slate-200 bg-white">
        <div class="flex items-center gap-2 text-xs">
            <button type="button" onclick="window.alvinaOpenGallery('{{ $fieldId }}')" class="text-[#A085AB] font-medium hover:underline">Change</button>
            <span class="text-slate-300">|</span>
            <button type="button" onclick="window.alvinaClearGalleryField('{{ $fieldId }}')" class="text-red-600 font-medium hover:underline">Remove</button>
        </div>
    </div>
</div>
