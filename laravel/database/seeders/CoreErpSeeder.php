<?php

namespace Database\Seeders;

use App\Models\Courier;
use App\Models\HrLeaveQuota;
use App\Models\ProductAttributeDefinition;
use App\Models\ProductCategory;
use App\Models\Store;
use Illuminate\Database\Seeder;

class CoreErpSeeder extends Seeder
{
    /**
     * Seed non-credential structural ERP defaults (main store, couriers, categories, attributes, leave quotas).
     */
    public function run(): void
    {
        Store::firstOrCreate(
            ['code' => 'ALVINA-MAIN'],
            [
                'name' => 'ALVINA Flagship Showroom',
                'type' => 'Showroom',
                'phone' => '01956591199',
                'address' => 'Mohammadpur, Adabor, Dhaka-1207',
                'currency' => 'BDT',
                'is_default' => true,
                'brand_colors' => [
                    'primary' => '#A085AB',
                    'hover' => '#C192D6',
                ],
            ]
        );

        $couriers = [
            ['code' => 'steadfast', 'name' => 'Steadfast Courier', 'is_default' => true],
            ['code' => 'pathao', 'name' => 'Pathao Courier', 'is_default' => false],
            ['code' => 'redx', 'name' => 'RedX Courier', 'is_default' => false],
            ['code' => 'ecourier', 'name' => 'eCourier', 'is_default' => false],
            ['code' => 'sundarban', 'name' => 'Sundarban Courier', 'is_default' => false],
            ['code' => 'carrybee', 'name' => 'CarryBee', 'is_default' => false],
            ['code' => 'paperfly', 'name' => 'Paperfly', 'is_default' => false],
        ];

        foreach ($couriers as $courier) {
            Courier::firstOrCreate(
                ['code' => $courier['code']],
                [
                    'name' => $courier['name'],
                    'is_active' => true,
                    'is_default' => $courier['is_default'],
                    'inside_dhaka_fee' => 80,
                    'sub_dhaka_fee' => 100,
                    'outside_dhaka_fee' => 150,
                    'config_meta' => ['cod_available' => true],
                ]
            );
        }

        $categories = [
            ['division' => 'Dress', 'name' => 'Three Piece', 'slug' => 'three-piece', 'sort_order' => 1],
            ['division' => 'Dress', 'name' => 'Kurti & Tunic', 'slug' => 'kurti-tunic', 'sort_order' => 2],
            ['division' => 'Dress', 'name' => 'Saree', 'slug' => 'saree', 'sort_order' => 3],
            ['division' => 'Dress', 'name' => 'Gown & Party Wear', 'slug' => 'gown-party-wear', 'sort_order' => 4],
            ['division' => 'Dress', 'name' => 'Girls Collection', 'slug' => 'girls-collection', 'sort_order' => 5],
            ['division' => 'Dress', 'name' => 'Jewellery & Accessories', 'slug' => 'jewellery-accessories', 'sort_order' => 6],
            ['division' => 'Skincare', 'name' => 'Cleansers & Face Wash', 'slug' => 'cleansers-face-wash', 'sort_order' => 7],
            ['division' => 'Skincare', 'name' => 'Serums & Treatments', 'slug' => 'serums-treatments', 'sort_order' => 8],
            ['division' => 'Skincare', 'name' => 'Moisturizers & Sunscreens', 'slug' => 'moisturizers-sunscreens', 'sort_order' => 9],
            ['division' => 'Skincare', 'name' => 'Makeup & Hair Care', 'slug' => 'makeup-hair-care', 'sort_order' => 10],
        ];

        foreach ($categories as $cat) {
            ProductCategory::firstOrCreate(
                ['slug' => $cat['slug']],
                [
                    'division' => $cat['division'],
                    'name' => $cat['name'],
                    'sort_order' => $cat['sort_order'],
                    'is_active' => true,
                ]
            );
        }

        $attributes = [
            ['type' => 'size', 'division' => 'Dress', 'name' => '36', 'code' => 'S-36', 'sort_order' => 1],
            ['type' => 'size', 'division' => 'Dress', 'name' => '38', 'code' => 'M-38', 'sort_order' => 2],
            ['type' => 'size', 'division' => 'Dress', 'name' => '40', 'code' => 'L-40', 'sort_order' => 3],
            ['type' => 'size', 'division' => 'Dress', 'name' => '42', 'code' => 'XL-42', 'sort_order' => 4],
            ['type' => 'size', 'division' => 'Dress', 'name' => '44', 'code' => 'XXL-44', 'sort_order' => 5],
            ['type' => 'size', 'division' => 'Dress', 'name' => 'Free Size', 'code' => 'FREE', 'sort_order' => 6],
            ['type' => 'stitching', 'division' => 'Dress', 'name' => 'Stitched', 'code' => 'STITCHED', 'sort_order' => 1],
            ['type' => 'stitching', 'division' => 'Dress', 'name' => 'Unstitched', 'code' => 'UNSTITCHED', 'sort_order' => 2],
            ['type' => 'fabric', 'division' => 'Dress', 'name' => 'Pure Cotton', 'code' => 'COTTON', 'sort_order' => 1],
            ['type' => 'fabric', 'division' => 'Dress', 'name' => 'Lawn', 'code' => 'LAWN', 'sort_order' => 2],
            ['type' => 'fabric', 'division' => 'Dress', 'name' => 'Georgette', 'code' => 'GEORGETTE', 'sort_order' => 3],
            ['type' => 'fabric', 'division' => 'Dress', 'name' => 'Muslin & Silk', 'code' => 'MUSLIN', 'sort_order' => 4],
            ['type' => 'fabric', 'division' => 'Dress', 'name' => 'Organza', 'code' => 'ORGANZA', 'sort_order' => 5],
        ];

        foreach ($attributes as $attr) {
            ProductAttributeDefinition::firstOrCreate(
                [
                    'type' => $attr['type'],
                    'division' => $attr['division'],
                    'name' => $attr['name'],
                ],
                [
                    'code' => $attr['code'],
                    'sort_order' => $attr['sort_order'],
                    'is_active' => true,
                ]
            );
        }

        HrLeaveQuota::firstOrCreate(
            ['role_or_grade' => 'All', 'year' => (int) now()->year],
            [
                'casual_days' => 10,
                'sick_days' => 14,
                'annual_days' => 15,
                'unpaid_max_days' => 30,
                'carry_forward_enabled' => false,
            ]
        );
    }
}
