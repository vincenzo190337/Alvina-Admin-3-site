<?php

namespace App\Providers;

use App\Models\BackupRecord;
use App\Models\BeautyBooking;
use App\Models\Customer;
use App\Models\FinancialTransaction;
use App\Models\LandingPage;
use App\Models\Order;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Shipment;
use App\Models\StaffMember;
use App\Models\StoreTransfer;
use App\Models\SystemSetting;
use App\Policies\BackupPolicy;
use App\Policies\CourierPolicy;
use App\Policies\CustomerPolicy;
use App\Policies\FinancePolicy;
use App\Policies\InventoryPolicy;
use App\Policies\LandingPagePolicy;
use App\Policies\OrderPolicy;
use App\Policies\ParlourPolicy;
use App\Policies\ProductPolicy;
use App\Policies\PurchasePolicy;
use App\Policies\SettingsPolicy;
use App\Policies\StaffPolicy;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Paginator::useTailwind();

        Gate::policy(Order::class, OrderPolicy::class);
        Gate::policy(Product::class, ProductPolicy::class);
        Gate::policy(Customer::class, CustomerPolicy::class);
        Gate::policy(SystemSetting::class, SettingsPolicy::class);
        Gate::policy(LandingPage::class, LandingPagePolicy::class);
        Gate::policy(StaffMember::class, StaffPolicy::class);
        Gate::policy(FinancialTransaction::class, FinancePolicy::class);
        Gate::policy(BackupRecord::class, BackupPolicy::class);
        Gate::policy(Shipment::class, CourierPolicy::class);
        Gate::policy(BeautyBooking::class, ParlourPolicy::class);
        Gate::policy(Purchase::class, PurchasePolicy::class);
        Gate::policy(StoreTransfer::class, InventoryPolicy::class);
    }
}
