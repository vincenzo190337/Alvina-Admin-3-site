<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MediaRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MediaGalleryController extends Controller
{
    private const ALLOWED_MIME_EXT = [
        'image/png' => 'png',
        'image/jpeg' => 'jpg',
        'image/jpg' => 'jpg',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    private const MAX_BYTES = 8 * 1024 * 1024;

    private function mediaRoot(): string
    {
        $root = storage_path('app/public/alvina_media');
        if (!is_dir($root)) {
            mkdir($root, 0755, true);
        }
        return $root;
    }

    public function index(Request $request): JsonResponse
    {
        $query = MediaRecord::query()->latest();
        if ($request->filled('folder') && $request->input('folder') !== 'All') {
            $query->where('folder', (string) $request->input('folder'));
        }
        if ($request->filled('search')) {
            $term = trim((string) $request->input('search'));
            $query->where('name', 'like', "%{$term}%");
        }

        return response()->json([
            'ok' => true,
            'media' => $query->get(),
        ]);
    }

    public function upload(Request $request): JsonResponse
    {
        $folder = trim((string) $request->input('folder', 'General')) ?: 'General';
        $customName = trim((string) $request->input('name', ''));
        $root = $this->mediaRoot();

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            if (!$file || !$file->isValid()) {
                return response()->json(['ok' => false, 'error' => 'Invalid uploaded file.'], 422);
            }
            $mime = (string) $file->getMimeType();
            if (!isset(self::ALLOWED_MIME_EXT[$mime])) {
                return response()->json(['ok' => false, 'error' => 'Unsupported image type. Allowed: PNG, JPG, WEBP, GIF.'], 422);
            }
            if ((int) $file->getSize() > self::MAX_BYTES) {
                return response()->json(['ok' => false, 'error' => 'File exceeds 8MB limit.'], 422);
            }

            $ext = self::ALLOWED_MIME_EXT[$mime];
            $originalName = $file->getClientOriginalName();
            $baseName = Str::slug(pathinfo($customName ?: $originalName, PATHINFO_FILENAME)) ?: 'image';
            $filename = $baseName . '-' . Str::random(8) . '.' . $ext;
            $file->move($root, $filename);

            $record = MediaRecord::create([
                'name' => $customName ?: pathinfo($originalName, PATHINFO_FILENAME),
                'original_name' => $originalName,
                'filename' => $filename,
                'folder' => $folder,
                'mime_type' => $mime,
                'size_bytes' => (int) filesize($root . DIRECTORY_SEPARATOR . $filename),
                'url' => '/api/media/' . $filename,
                'uploaded_by' => optional($request->user())->name ?? 'Admin',
            ]);

            return response()->json(['ok' => true, 'item' => $record], 201);
        }

        $dataUrl = (string) $request->input('dataUrl', '');
        if (!preg_match('/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/', $dataUrl, $matches)) {
            return response()->json(['ok' => false, 'error' => 'Provide an uploaded image file or valid base64 dataUrl.'], 422);
        }

        $mime = $matches[1];
        $binary = base64_decode($matches[2], true);
        if ($binary === false || strlen($binary) === 0 || strlen($binary) > self::MAX_BYTES) {
            return response()->json(['ok' => false, 'error' => 'Invalid or oversized image payload (max 8MB).'], 422);
        }

        $ext = self::ALLOWED_MIME_EXT[$mime];
        $displayName = $customName ?: ('upload-' . date('Ymd-His'));
        $baseName = Str::slug(pathinfo($displayName, PATHINFO_FILENAME)) ?: 'image';
        $filename = $baseName . '-' . Str::random(8) . '.' . $ext;
        file_put_contents($root . DIRECTORY_SEPARATOR . $filename, $binary);

        $record = MediaRecord::create([
            'name' => $displayName,
            'original_name' => $displayName . '.' . $ext,
            'filename' => $filename,
            'folder' => $folder,
            'mime_type' => $mime,
            'size_bytes' => strlen($binary),
            'url' => '/api/media/' . $filename,
            'uploaded_by' => optional($request->user())->name ?? 'Admin',
        ]);

        return response()->json(['ok' => true, 'item' => $record], 201);
    }

    public function serve(string $filename): BinaryFileResponse|JsonResponse
    {
        if (!preg_match('/^[A-Za-z0-9._-]+$/', $filename)) {
            return response()->json(['ok' => false, 'error' => 'Invalid filename.'], 400);
        }

        $rootReal = realpath($this->mediaRoot());
        $targetReal = realpath($this->mediaRoot() . DIRECTORY_SEPARATOR . $filename);

        if (!$rootReal || !$targetReal || !str_starts_with($targetReal, $rootReal . DIRECTORY_SEPARATOR) || !is_file($targetReal)) {
            return response()->json(['ok' => false, 'error' => 'Media file not found.'], 404);
        }

        return response()->file($targetReal);
    }

    public function destroy(int $id): JsonResponse
    {
        $record = MediaRecord::findOrFail($id);
        $rootReal = realpath($this->mediaRoot());
        $targetReal = realpath($this->mediaRoot() . DIRECTORY_SEPARATOR . $record->filename);

        if ($rootReal && $targetReal && str_starts_with($targetReal, $rootReal . DIRECTORY_SEPARATOR) && is_file($targetReal)) {
            @unlink($targetReal);
        }

        $record->delete();

        return response()->json(['ok' => true]);
    }
}
