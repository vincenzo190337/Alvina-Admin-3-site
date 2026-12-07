<?php

namespace Database\Seeders;

use App\Models\SystemSetting;
use App\Services\FeatureFlagService;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed non-credential ALVINA business defaults, chart of accounts, couriers, and module flags.
     * Administrator accounts are NEVER seeded here — create them via: php artisan admin:create
     */
    public function run(): void
    {
        $defaults = [
            [
                'key' => 'general_settings',
                'section' => 'general',
                'value' => [
                    'brand_name' => 'ALVINA',
                    'currency_code' => 'BDT',
                    'currency_symbol' => '৳',
                    'timezone' => 'Asia/Dhaka',
                    'language' => 'en',
                ],
            ],
            [
                'key' => 'feature_flags',
                'section' => 'system',
                'value' => FeatureFlagService::OPTIONAL_MODULES,
            ],
            [
                'key' => 'delivery_settings',
                'section' => 'delivery',
                'value' => [
                    'inside_dhaka_fee' => 80,
                    'sub_dhaka_fee' => 100,
                    'outside_dhaka_fee' => 150,
                    'processing_window' => '6–7 days',
                ],
            ],
            [
                'key' => 'order_settings',
                'section' => 'order',
                'value' => [
                    'loyalty_points_per_unit' => 100,
                    'loyalty_reward_bdt' => 50,
                    'exchange_window' => '',
                ],
            ],
            [
                'key' => 'payment_tax_settings',
                'section' => 'payment_tax',
                'value' => [
                    'bkash_number' => '01956-591199',
                    'nagad_number' => '01956-591199',
                    'rocket_number' => '',
                    'default_tax_pct' => 0,
                ],
            ],
            [
                'key' => 'business_invoice_settings',
                'section' => 'business_invoice',
                'value' => [
                    'business_name' => 'ALVINA',
                    'phone' => '01956591199',
                    'address' => 'Mohammadpur, Adabor, Dhaka-1207',
                    'email' => '',
                    'support_email' => '',
                ],
            ],
            [
                'key' => 'theme_settings',
                'section' => 'appearance',
                'value' => [
                    'primary_color' => '#A085AB',
                    'hover_color' => '#C192D6',
                    'surface_mode' => 'light',
                ],
            ],
        ];

        foreach ($defaults as $item) {
            SystemSetting::firstOrCreate(
                ['key' => $item['key']],
                ['section' => $item['section'], 'value' => $item['value']]
            );
        }

        $this->call([
            CoreErpSeeder::class,
            FinanceAccountsSeeder::class,
            ParlourAndTemplatesSeeder::class,
        ]);
    }
}
