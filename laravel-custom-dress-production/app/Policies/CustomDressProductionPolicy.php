<?php

namespace App\Policies;

use Illuminate\Auth\Access\HandlesAuthorization;
use Illuminate\Support\Facades\Gate;

class CustomDressProductionPolicy
{
    use HandlesAuthorization;

    public const PERMISSIONS = [
        'cdp.order_book.view',
        'cdp.order_book.create',
        'cdp.order_book.edit',
        'cdp.order_book.delete',
        'cdp.order_book.import',
        'cdp.designs.view',
        'cdp.designs.manage',
        'cdp.production.view',
        'cdp.production.assign_karigor',
        'cdp.production.send_work',
        'cdp.production.receive_work',
        'cdp.karigor.payments.view',
        'cdp.karigor.payments.record',
        'cdp.tailoring.view',
        'cdp.tailoring.assign',
        'cdp.tailoring.send',
        'cdp.tailoring.receive',
        'cdp.tailor.payments.view',
        'cdp.tailor.payments.record',
        'cdp.qc.view',
        'cdp.qc.perform',
        'cdp.customer.lookup',
        'cdp.customer.address.manage',
        'cdp.billing.generate',
        'cdp.billing.edit_draft',
        'cdp.courier.book',
        'cdp.reports.view',
        'cdp.settings.manage',
    ];

    public static function registerGates(): void
    {
        foreach (self::PERMISSIONS as $permission) {
            Gate::define($permission, function ($user) use ($permission) {
                if (method_exists($user, 'hasRole') && ($user->hasRole('Founder') || $user->hasRole('Super Admin'))) {
                    return true;
                }
                if (method_exists($user, 'hasPermissionTo')) {
                    return $user->hasPermissionTo($permission);
                }
                return in_array($permission, $user->granted_permissions ?? [], true);
            });
        }
    }
}
