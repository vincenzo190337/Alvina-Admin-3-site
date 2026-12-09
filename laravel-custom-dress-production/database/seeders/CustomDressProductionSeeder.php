<?php

namespace Database\Seeders;

use App\Models\CustomDress\CustomDressDesign;
use App\Models\CustomDress\CustomDressSetting;
use App\Models\CustomDress\Karigor;
use App\Models\CustomDress\Tailor;
use App\Policies\CustomDressProductionPolicy;
use Illuminate\Database\Seeder;

class CustomDressProductionSeeder extends Seeder
{
    public function run(): void
    {
        // Seed permissions if Spatie Permission is installed
        if (class_exists(\Spatie\Permission\Models\Permission::class)) {
            foreach (CustomDressProductionPolicy::PERMISSIONS as $perm) {
                \Spatie\Permission\Models\Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
            }
        }

        CustomDressSetting::firstOrCreate([], [
            'order_prefix' => 'CDP-',
            'invoice_prefix' => 'INV-CDP-',
            'default_karigor_rate' => 450,
            'default_tailor_rate' => 350,
            'default_material_cost' => 1200,
            'allow_partial_production' => true,
            'allow_partial_receiving' => true,
            'require_qc_before_billing' => true,
            'require_manual_address_before_billing' => true,
            'allow_over_receiving_with_warning' => false,
        ]);

        $designs = [
            ['design_code' => 'A01 SBDN', 'design_name' => 'Denim koti A01 SBDN', 'category' => 'Denim Koti', 'default_selling_price' => 3650, 'default_material_cost' => 1150, 'default_karigor_rate' => 450, 'default_tailor_rate' => 350],
            ['design_code' => 'VS-SEA-GREEN', 'design_name' => 'VS Velvet Sea Green', 'category' => 'Velvet Dress', 'default_selling_price' => 4450, 'default_material_cost' => 1450, 'default_karigor_rate' => 520, 'default_tailor_rate' => 380],
            ['design_code' => 'A03 SBDN-MG', 'design_name' => 'Denim koti A03 SBDN Magenta', 'category' => 'Denim Koti', 'default_selling_price' => 3850, 'default_material_cost' => 1200, 'default_karigor_rate' => 460, 'default_tailor_rate' => 360],
            ['design_code' => 'A03 SBDN-BK', 'design_name' => 'Denim koti A03 SBDN Black', 'category' => 'Denim Koti', 'default_selling_price' => 3850, 'default_material_cost' => 1200, 'default_karigor_rate' => 460, 'default_tailor_rate' => 360],
            ['design_code' => 'A40 SBDN', 'design_name' => 'Kaftan Silk A40 SBDN', 'category' => 'Kaftan', 'default_selling_price' => 4950, 'default_material_cost' => 1650, 'default_karigor_rate' => 550, 'default_tailor_rate' => 400],
            ['design_code' => 'A55', 'design_name' => 'Organza Festive Set A55', 'category' => 'Festive Custom', 'default_selling_price' => 5400, 'default_material_cost' => 1850, 'default_karigor_rate' => 600, 'default_tailor_rate' => 420],
        ];

        foreach ($designs as $design) {
            CustomDressDesign::updateOrCreate(
                ['design_code' => $design['design_code']],
                array_merge($design, [
                    'default_sizes' => ['36', '38', '40', '42', '44', 'Custom'],
                    'pant_options' => ['Straight Pant', 'Palazzo', 'Salwar'],
                    'estimated_production_days' => 5,
                    'status' => 'Active',
                ])
            );
        }

        Karigor::updateOrCreate(['karigor_code' => 'KRG-01'], [
            'name' => 'Md. Rafiqul Handwork',
            'phone' => '01711223344',
            'address' => 'Mirpur-10, Dhaka',
            'specialty' => 'Handwork & Karchupi',
            'default_rate_per_piece' => 450,
            'status' => 'Active',
        ]);

        Karigor::updateOrCreate(['karigor_code' => 'KRG-02'], [
            'name' => 'Jamal Embroidery House',
            'phone' => '01812334455',
            'address' => 'Keraniganj, Dhaka',
            'specialty' => 'Embroidery & Block',
            'default_rate_per_piece' => 480,
            'status' => 'Active',
        ]);

        Tailor::updateOrCreate(['tailor_code' => 'TLR-01'], [
            'name' => 'Master Salam Tailors',
            'phone' => '01911556677',
            'shop_or_location' => 'Banani Road 11, Dhaka',
            'specialty' => 'Custom Dress & Pant Cutting',
            'default_rate_per_piece' => 350,
            'status' => 'Active',
        ]);

        Tailor::updateOrCreate(['tailor_code' => 'TLR-02'], [
            'name' => 'Noor Finishing Master',
            'phone' => '01611778899',
            'shop_or_location' => 'Dhanmondi 27, Dhaka',
            'specialty' => 'Boutique Tailoring & Finishing',
            'default_rate_per_piece' => 380,
            'status' => 'Active',
        ]);
    }
}
