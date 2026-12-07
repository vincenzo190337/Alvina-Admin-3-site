<?php

namespace App\Policies;

use App\Models\Customer;
use App\Models\User;

class CustomerPolicy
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
        return $this->allow($user, 'customers.view');
    }

    public function update(User $user, Customer $customer): bool
    {
        return $this->allow($user, 'customers.manage');
    }

    public function block(User $user, Customer $customer): bool
    {
        return $this->allow($user, 'customers.block');
    }
}
