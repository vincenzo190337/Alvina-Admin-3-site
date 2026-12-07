<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\BankMfsAccount;
use App\Models\TaxRule;
use Illuminate\Database\Seeder;

class FinanceAccountsSeeder extends Seeder
{
    /**
     * Seed baseline Chart of Accounts, Cash/Bank/MFS settlement accounts, and Tax rule defaults.
     * Rocket number intentionally starts blank for the store owner to populate.
     */
    public function run(): void
    {
        $accounts = [
            ['code' => '1001', 'name' => 'Showroom Cash in Hand', 'type' => 'Asset', 'sub_type' => 'Cash'],
            ['code' => '1002', 'name' => 'bKash Merchant Account', 'type' => 'Asset', 'sub_type' => 'Mobile Banking'],
            ['code' => '1003', 'name' => 'Nagad Merchant Account', 'type' => 'Asset', 'sub_type' => 'Mobile Banking'],
            ['code' => '1004', 'name' => 'Rocket Account', 'type' => 'Asset', 'sub_type' => 'Mobile Banking'],
            ['code' => '1010', 'name' => 'Primary Bank Account', 'type' => 'Asset', 'sub_type' => 'Bank'],
            ['code' => '1100', 'name' => 'Courier COD Receivable', 'type' => 'Asset', 'sub_type' => 'Receivable'],
            ['code' => '2001', 'name' => 'Supplier Accounts Payable', 'type' => 'Liability', 'sub_type' => 'Payable'],
            ['code' => '4001', 'name' => 'Dress & Apparel Sales Revenue', 'type' => 'Income', 'sub_type' => 'Sales'],
            ['code' => '4002', 'name' => 'Skincare Sales Revenue', 'type' => 'Income', 'sub_type' => 'Sales'],
            ['code' => '4003', 'name' => 'Beauty Parlour Service Revenue', 'type' => 'Income', 'sub_type' => 'Sales'],
            ['code' => '5001', 'name' => 'Cost of Goods Sold (COGS)', 'type' => 'Expense', 'sub_type' => 'COGS'],
            ['code' => '5100', 'name' => 'Courier & Delivery Expense', 'type' => 'Expense', 'sub_type' => 'Operating'],
            ['code' => '5200', 'name' => 'Marketing & Ad Spend', 'type' => 'Expense', 'sub_type' => 'Operating'],
            ['code' => '5300', 'name' => 'Salaries & Payroll Expense', 'type' => 'Expense', 'sub_type' => 'Payroll'],
        ];

        foreach ($accounts as $acc) {
            Account::firstOrCreate(
                ['code' => $acc['code']],
                [
                    'name' => $acc['name'],
                    'type' => $acc['type'],
                    'sub_type' => $acc['sub_type'],
                    'current_balance' => 0,
                    'is_active' => true,
                ]
            );
        }

        $mfsAccounts = [
            [
                'account_code' => 'CASH-MAIN',
                'account_name' => 'Showroom Cash Drawer',
                'provider' => 'Cash',
                'account_number' => null,
                'account_type' => 'Cash',
                'is_default' => true,
            ],
            [
                'account_code' => 'BKASH-MAIN',
                'account_name' => 'ALVINA bKash',
                'provider' => 'bKash',
                'account_number' => '01956-591199',
                'account_type' => 'MFS',
                'is_default' => false,
            ],
            [
                'account_code' => 'NAGAD-MAIN',
                'account_name' => 'ALVINA Nagad',
                'provider' => 'Nagad',
                'account_number' => '01956-591199',
                'account_type' => 'MFS',
                'is_default' => false,
            ],
            [
                'account_code' => 'ROCKET-MAIN',
                'account_name' => 'ALVINA Rocket',
                'provider' => 'Rocket',
                'account_number' => '',
                'account_type' => 'MFS',
                'is_default' => false,
            ],
        ];

        foreach ($mfsAccounts as $mfs) {
            BankMfsAccount::firstOrCreate(
                ['account_code' => $mfs['account_code']],
                [
                    'account_name' => $mfs['account_name'],
                    'provider' => $mfs['provider'],
                    'account_number' => $mfs['account_number'],
                    'account_type' => $mfs['account_type'],
                    'current_balance' => 0,
                    'is_active' => true,
                    'is_default' => $mfs['is_default'],
                ]
            );
        }

        TaxRule::firstOrCreate(
            ['name' => 'Standard Retail VAT (0% Default)', 'division' => 'All'],
            [
                'rate_pct' => 0,
                'is_inclusive' => true,
                'is_active' => true,
            ]
        );
    }
}
