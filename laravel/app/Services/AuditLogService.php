<?php

namespace App\Services;

use App\Models\ActivityAuditLog;
use Illuminate\Http\Request;

class AuditLogService
{
    public function record(
        string $module,
        string $action,
        ?string $subjectType = null,
        string|int|null $subjectId = null,
        array $changes = [],
        ?Request $request = null,
        ?string $actorName = null,
        ?string $actorRole = null,
        ?int $actorId = null
    ): ActivityAuditLog {
        $req = $request ?? request();
        $user = $req?->user();

        return ActivityAuditLog::create([
            'actor_id' => $actorId ?? ($user?->id),
            'actor_name' => $actorName ?? ($user?->name ?? 'System'),
            'actor_role' => $actorRole ?? ($user?->role ?? 'Admin'),
            'module' => $module,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId !== null ? (string) $subjectId : null,
            'changes' => $changes,
            'ip_address' => $req?->ip(),
            'occurred_at' => now(),
        ]);
    }
}
