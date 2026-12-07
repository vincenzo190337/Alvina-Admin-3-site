<?php

namespace App\Livewire;

use App\Models\MediaRecord;
use Livewire\Attributes\On;
use Livewire\Component;
use Livewire\WithFileUploads;

class MediaGalleryModal extends Component
{
    use WithFileUploads;

    public bool $open = false;
    public string $targetField = '';
    public string $search = '';
    public $uploadFile = null;

    #[On('open-media-gallery')]
    public function openModal(string $targetField = ''): void
    {
        $this->targetField = $targetField;
        $this->open = true;
    }

    public function closeModal(): void
    {
        $this->open = false;
        $this->reset(['uploadFile']);
    }

    public function updatedUploadFile(): void
    {
        $this->validate([
            'uploadFile' => ['required', 'image', 'max:5120'],
        ]);

        $stored = $this->uploadFile->store('media/general', 'public');
        $record = MediaRecord::create([
            'file_name' => basename($stored),
            'original_file_name' => $this->uploadFile->getClientOriginalName(),
            'mime_type' => $this->uploadFile->getMimeType() ?: 'image/jpeg',
            'size_bytes' => $this->uploadFile->getSize(),
            'folder' => 'general',
            'url' => asset('storage/' . $stored),
            'uploaded_by' => auth()->user()?->name ?? 'Admin',
        ]);

        $this->reset('uploadFile');
        $this->selectImage($record->url, $record->original_file_name);
    }

    public function selectImage(string $url, string $name = ''): void
    {
        $this->dispatch('media-selected', targetField: $this->targetField, url: $url, name: $name);
        $this->open = false;
    }

    public function render()
    {
        $query = MediaRecord::latest();
        if (trim($this->search) !== '') {
            $term = trim($this->search);
            $query->where('original_file_name', 'like', "%{$term}%");
        }

        return view('livewire.media-gallery-modal', [
            'items' => $query->take(48)->get(),
        ]);
    }
}
