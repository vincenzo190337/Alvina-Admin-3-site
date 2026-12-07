<?php

namespace App\Policies;

use App\Models\LandingPage;
use App\Models\User;

class LandingPagePolicy
{
    private function allow(User $user, string $perm): bool
    {
        if (in_array($user->role, ['Founder', 'Super Admin', 'Admin'], true)) {
            return true;
        }

        return in_array($perm, $user->granted_permissions ?? [], true);
    }

    public function viewAny(User $user): bool
    {
        return $this->allow($user, 'landings.view');
    }

    public function create(User $user): bool
    {
        return $this->allow($user, 'landings.manage');
    }

    public function update(User $user, LandingPage $page): bool
    {
        return $this->allow($user, 'landings.manage');
    }

    public function delete(User $user, LandingPage $page): bool
    {
        return $this->allow($user, 'landings.manage');
    }
}
