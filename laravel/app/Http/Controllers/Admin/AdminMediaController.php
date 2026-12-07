<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MediaRecord;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AdminMediaController extends Controller
{
    public function index(Request $request)
    {
        $query = MediaRecord::latest();
        if ($request->filled('folder') && $request->input('folder') !== 'all') {
            $query->where('folder', (string) $request->input('folder'));
        }
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where('original_file_name', 'like', "%{$s}%");
        }

        if ($request->expectsJson()) {
            return response()->json([
                'items' => $query->take(100)->get(),
            ]);
        }

        $folders = MediaRecord::select('folder')->distinct()->pluck('folder')->toArray();

        return view('admin.media.index', [
            'media' => $query->paginate(36)->withQueryString(),
            'folders' => $folders,
        ]);
    }

    public function pickerJson(Request $request): JsonResponse
    {
        $query = MediaRecord::latest();
        if ($request->filled('folder') && $request->input('folder') !== 'all') {
            $query->where('folder', (string) $request->input('folder'));
        }
        if ($request->filled('search')) {
            $s = trim((string) $request->input('search'));
            $query->where('original_file_name', 'like', "%{$s}%");
        }

        return response()->json([
            'ok' => true,
            'items' => $query->take(120)->get(),
        ]);
    }

    public function upload(Request $request)
    {
        $request->validate([
            'file' => ['required', 'image', 'max:5120'],
            'folder' => ['nullable', 'string', 'max:60'],
        ]);

        $file = $request->file('file');
        $folder = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $request->input('folder', 'general')) ?: 'general';
        $storedName = Str::uuid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs("media/{$folder}", $storedName, 'public');

        $record = MediaRecord::create([
            'file_name' => $storedName,
            'original_file_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?: 'image/jpeg',
            'size_bytes' => $file->getSize(),
            'folder' => $folder,
            'url' => Storage::disk('public')->url($path),
            'uploaded_by' => $request->user()?->name ?? 'Admin',
        ]);

        if ($request->expectsJson()) {
            return response()->json(['ok' => true, 'record' => $record], 201);
        }

        return back()->with('success', 'Image uploaded to Media Gallery.');
    }

    public function bulkUpload(Request $request)
    {
        $request->validate([
            'files' => ['required', 'array', 'min:1'],
            'files.*' => ['image', 'max:5120'],
            'folder' => ['nullable', 'string', 'max:60'],
        ]);

        $folder = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $request->input('folder', 'general')) ?: 'general';
        $count = 0;

        foreach ($request->file('files') as $file) {
            $storedName = Str::uuid() . '.' . $file->getClientOriginalExtension();
            $path = $file->storeAs("media/{$folder}", $storedName, 'public');

            MediaRecord::create([
                'file_name' => $storedName,
                'original_file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType() ?: 'image/jpeg',
                'size_bytes' => $file->getSize(),
                'folder' => $folder,
                'url' => Storage::disk('public')->url($path),
                'uploaded_by' => $request->user()?->name ?? 'Admin',
            ]);
            $count++;
        }

        return back()->with('success', "Uploaded {$count} image(s) to Media Gallery.");
    }

    public function createFolder(Request $request)
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:60']]);
        $folder = preg_replace('/[^a-zA-Z0-9_-]/', '-', strtolower($data['name'])) ?: 'folder';
        $setting = SystemSetting::firstOrNew(['key' => 'media_folders']);
        $setting->section = 'media';
        $folders = is_array($setting->value['folders'] ?? null) ? $setting->value['folders'] : [];
        if (! in_array($folder, $folders, true)) {
            $folders[] = $folder;
        }
        $setting->value = ['folders' => $folders];
        $setting->save();

        return back()->with('success', "Folder '{$folder}' created.");
    }

    public function rename(Request $request, MediaRecord $media)
    {
        $data = $request->validate(['original_file_name' => ['required', 'string', 'max:180']]);
        $media->update(['original_file_name' => $data['original_file_name']]);

        return back()->with('success', 'Media item renamed.');
    }

    public function bulkDestroy(Request $request)
    {
        $data = $request->validate([
            'media_ids' => ['required', 'array', 'min:1'],
            'media_ids.*' => ['integer', 'exists:media_records,id'],
        ]);

        foreach (MediaRecord::whereIn('id', $data['media_ids'])->get() as $media) {
            Storage::disk('public')->delete("media/{$media->folder}/{$media->file_name}");
            $media->delete();
        }

        return back()->with('success', 'Selected media files deleted.');
    }

    public function destroy(Request $request, MediaRecord $media): JsonResponse|\Illuminate\Http\RedirectResponse
    {
        Storage::disk('public')->delete("media/{$media->folder}/{$media->file_name}");
        $media->delete();

        if ($request->expectsJson()) {
            return response()->json(['ok' => true]);
        }

        return back()->with('success', 'Image deleted from gallery.');
    }
}
