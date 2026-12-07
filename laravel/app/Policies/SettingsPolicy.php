<?php

namespace App\Policies;

use App\Models\SystemSetting;
use App\Models\User;

class SettingsPolicy
{
    public function viewAny(User $user): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin', 'Admin'], true)
            || in_array('settings.view', $user->granted_permissions ?? [], true);
    }

    public function update(User $user, ?SystemSetting $setting = null): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin'], true)
            || in_array('settings.manage', $user->granted_permissions ?? [], true);
    }

    public function dangerZone(User $user): bool
    {
        return $user->role === 'Founder';
    }
}
