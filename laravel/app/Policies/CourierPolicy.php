<?php

namespace App\Policies;

use App\Models\Shipment;
use App\Models\User;

class CourierPolicy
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
        return $this->allow($user, 'couriers.view');
    }

    public function dispatch(User $user): bool
    {
        return $this->allow($user, 'couriers.dispatch');
    }

    public function update(User $user, Shipment $shipment): bool
    {
        return $this->allow($user, 'couriers.manage');
    }
}
