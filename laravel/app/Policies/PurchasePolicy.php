<?php

namespace App\Policies;

use App\Models\Purchase;
use App\Models\User;

class PurchasePolicy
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
        return $this->allow($user, 'purchases.view');
    }

    public function create(User $user): bool
    {
        return $this->allow($user, 'purchases.create');
    }

    public function update(User $user, Purchase $purchase): bool
    {
        return $this->allow($user, 'purchases.manage');
    }
}
