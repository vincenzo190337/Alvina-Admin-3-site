<?php

namespace App\Policies;

use App\Models\Product;
use App\Models\User;

class ProductPolicy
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
        return $this->allow($user, 'products.view');
    }

    public function create(User $user): bool
    {
        return $this->allow($user, 'products.manage');
    }

    public function update(User $user, Product $product): bool
    {
        return $this->allow($user, 'products.manage');
    }

    public function delete(User $user, Product $product): bool
    {
        return $this->allow($user, 'products.manage');
    }
}
