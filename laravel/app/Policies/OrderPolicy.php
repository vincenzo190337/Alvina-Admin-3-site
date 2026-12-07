<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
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
        return $this->allow($user, 'orders.view');
    }

    public function create(User $user): bool
    {
        return $this->allow($user, 'orders.create');
    }

    public function update(User $user, Order $order): bool
    {
        return $this->allow($user, 'orders.manage');
    }

    public function delete(User $user, Order $order): bool
    {
        return $this->allow($user, 'orders.delete');
    }
}
