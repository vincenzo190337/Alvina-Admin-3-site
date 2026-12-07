<?php

namespace App\Policies;

use App\Models\StoreTransfer;
use App\Models\User;

class InventoryPolicy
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
        return $this->allow($user, 'inventory.view');
    }

    public function adjust(User $user): bool
    {
        return $this->allow($user, 'inventory.adjust');
    }

    public function transfer(User $user, ?StoreTransfer $transfer = null): bool
    {
        return $this->allow($user, 'inventory.transfer');
    }
}
