<?php

namespace App\Policies;

use App\Models\FinancialTransaction;
use App\Models\User;

class FinancePolicy
{
    public function viewAny(User $user): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin', 'Admin'], true)
            || in_array('finance.view', $user->granted_permissions ?? [], true);
    }

    public function record(User $user, ?FinancialTransaction $tx = null): bool
    {
        return in_array($user->role, ['Founder', 'Super Admin', 'Admin'], true)
            || in_array('finance.manage', $user->granted_permissions ?? [], true);
    }
}
