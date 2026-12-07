<?php

namespace App\Policies;

use App\Models\BackupRecord;
use App\Models\User;

class BackupPolicy
{
    public function create(User $user): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin'], true)
            || in_array('settings.backup.create', $user->granted_permissions ?? [], true);
    }

    public function restore(User $user, BackupRecord $backup): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin'], true)
            || in_array('settings.backup.restore', $user->granted_permissions ?? [], true);
    }
}
