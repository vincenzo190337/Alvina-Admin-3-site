<?php

namespace Database\Seeders;

use App\Models\NotificationTemplate;
use App\Models\WebsiteSection;
use Illuminate\Database\Seeder;

class ParlourAndTemplatesSeeder extends Seeder
{
    /**
     * Seed SMS/WhatsApp notification templates and website storefront section schema layout.
     * No demo bookings, fake reviews, or placeholder customers are created.
     */
    public function run(): void
    {
        $templates = [
            [
                'code' => 'order_placed_sms',
                'name' => 'Order Placed Confirmation',
                'channel' => 'sms',
                'event_key' => 'order_placed',
                'body_en' => 'Dear {{customer_name}}, your ALVINA order {{order_number}} (Total: ৳{{total_amount}}) has been received. Processing takes 6–7 days.',
                'body_bn' => 'প্রিয় {{customer_name}}, আপনার ALVINA অর্ডার {{order_number}} (মোট: ৳{{total_amount}}) গ্রহণ করা হয়েছে।',
                'variables' => ['customer_name', 'order_number', 'total_amount'],
            ],
            [
                'code' => 'order_shipped_sms',
                'name' => 'Order Dispatched to Courier',
                'channel' => 'sms',
                'event_key' => 'order_shipped',
                'body_en' => 'Your ALVINA order {{order_number}} has been dispatched via {{courier_name}}. Tracking: {{tracking_code}}.',
                'body_bn' => 'আপনার ALVINA অর্ডার {{order_number}} {{courier_name}}-এর মাধ্যমে পাঠানো হয়েছে। ট্র্যাকিং: {{tracking_code}}।',
                'variables' => ['order_number', 'courier_name', 'tracking_code'],
            ],
            [
                'code' => 'booking_confirmed_sms',
                'name' => 'Beauty Parlour Appointment Confirmed',
                'channel' => 'sms',
                'event_key' => 'booking_confirmed',
                'body_en' => 'Dear {{customer_name}}, your ALVINA Beauty Parlour appointment {{booking_code}} is confirmed for {{booking_date}} at {{time_slot}}.',
                'body_bn' => 'প্রিয় {{customer_name}}, আপনার ALVINA বিউটি পার্লার অ্যাপয়েন্টমেন্ট {{booking_code}} ({{booking_date}}, {{time_slot}}) কনফার্ম হয়েছে।',
                'variables' => ['customer_name', 'booking_code', 'booking_date', 'time_slot'],
            ],
            [
                'code' => 'security_otp_sms',
                'name' => 'Customer Security OTP',
                'channel' => 'sms',
                'event_key' => 'otp',
                'body_en' => 'Your ALVINA verification code is {{otp_code}}. Valid for 5 minutes.',
                'body_bn' => 'আপনার ALVINA ভেরিফিকেশন কোড {{otp_code}}। এটি ৫ মিনিটের জন্য কার্যকর।',
                'variables' => ['otp_code'],
            ],
        ];

        foreach ($templates as $tpl) {
            NotificationTemplate::firstOrCreate(
                ['code' => $tpl['code']],
                [
                    'name' => $tpl['name'],
                    'channel' => $tpl['channel'],
                    'event_key' => $tpl['event_key'],
                    'body_en' => $tpl['body_en'],
                    'body_bn' => $tpl['body_bn'],
                    'variables' => $tpl['variables'],
                    'is_active' => true,
                ]
            );
        }

        $sections = [
            ['section_key' => 'announcement_bar', 'division' => 'All', 'title' => 'Announcement Bar', 'sort_order' => 1],
            ['section_key' => 'hero_slider', 'division' => 'All', 'title' => 'Hero Banner Slider', 'sort_order' => 2],
            ['section_key' => 'shop_by_category', 'division' => 'All', 'title' => 'Shop By Category', 'sort_order' => 3],
            ['section_key' => 'new_arrivals', 'division' => 'Dress', 'title' => 'New Arrivals', 'sort_order' => 4],
            ['section_key' => 'best_sellers', 'division' => 'All', 'title' => 'Best Sellers', 'sort_order' => 5],
            ['section_key' => 'womens_collection', 'division' => 'Dress', 'title' => "Women's Collection", 'sort_order' => 6],
            ['section_key' => 'beauty_skincare', 'division' => 'Skincare', 'title' => 'Skincare & Beauty', 'sort_order' => 7],
            ['section_key' => 'special_offers', 'division' => 'All', 'title' => 'Special Offers', 'sort_order' => 8],
            ['section_key' => 'customer_reviews', 'division' => 'All', 'title' => 'Customer Reviews', 'sort_order' => 9],
            ['section_key' => 'newsletter', 'division' => 'All', 'title' => 'Newsletter Subscription', 'sort_order' => 10],
            ['section_key' => 'footer', 'division' => 'All', 'title' => 'Storefront Footer', 'sort_order' => 11],
        ];

        foreach ($sections as $section) {
            WebsiteSection::firstOrCreate(
                ['section_key' => $section['section_key']],
                [
                    'division' => $section['division'],
                    'title' => $section['title'],
                    'sort_order' => $section['sort_order'],
                    'is_active' => true,
                ]
            );
        }
    }
}
