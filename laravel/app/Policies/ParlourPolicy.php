<?php

namespace App\Policies;

use App\Models\BeautyBooking;
use App\Models\User;

class ParlourPolicy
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
        return $this->allow($user, 'parlour.view');
    }

    public function create(User $user): bool
    {
        return $this->allow($user, 'parlour.create');
    }

    public function update(User $user, BeautyBooking $booking): bool
    {
        return $this->allow($user, 'parlour.manage');
    }
}
