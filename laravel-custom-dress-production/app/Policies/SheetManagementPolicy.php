<?php

namespace App\Policies;

use App\Models\SheetManagement\SmPermission;
use App\Models\SheetManagement\SmSpreadsheet;
use App\Models\User;

class SheetManagementPolicy
{
    public function allowsSpreadsheetAction(User $user, SmSpreadsheet $spreadsheet, string $action): bool
    {
        if (in_array($user->role ?? '', ['Founder', 'Super Admin', 'Admin'], true)) {
            return true;
        }

        $rule = SmPermission::where('spreadsheet_id', $spreadsheet->id)
            ->where('staff_user_id', $user->id)
            ->first();

        if ($rule) {
            return $rule->active && in_array($action, $rule->actions ?? [], true);
        }

        return false;
    }
}
