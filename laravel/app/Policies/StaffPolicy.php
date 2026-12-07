<?php

namespace App\Policies;

use App\Models\StaffMember;
use App\Models\User;

class StaffPolicy
{
    public function viewAny(User $user): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin', 'Admin'], true)
            || in_array('hr.view', $user->granted_permissions ?? [], true);
    }

    public function manage(User $user, ?StaffMember $staff = null): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin'], true)
            || in_array('hr.manage', $user->granted_permissions ?? [], true);
    }
}
