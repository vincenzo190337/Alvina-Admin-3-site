<?php
/**
 * Plugin Name: ALVINA Commerce & Boutique Manager
 * Plugin URI: https://alvinawomen.com
 * Description: Complete multi-merchant boutique apparel management, sizes 36-56, live Cash on Delivery (COD) order form, courier fraud checker, and invoice print for WordPress.
 * Version: 1.0.0
 * Author: ALVINA Commerce
 * Author URI: https://alvinawomen.com
 * Text Domain: alvina-commerce
 * License: GPL2
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

define('ALVINA_COMMERCE_VERSION', '1.0.0');
define('ALVINA_COMMERCE_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('ALVINA_COMMERCE_PLUGIN_URL', plugin_dir_url(__FILE__));

/**
 * Register WordPress Admin Menu
 */
function alvina_commerce_add_admin_menu() {
    add_menu_page(
        __('ALVINA Boutique', 'alvina-commerce'),
        __('ALVINA Commerce', 'alvina-commerce'),
        'manage_options',
        'alvina-commerce',
        'alvina_commerce_render_admin_page',
        'dashicons-cart',
        25
    );

    add_submenu_page(
        'alvina-commerce',
        __('Dashboard & Orders', 'alvina-commerce'),
        __('ড্যাশবোর্ড ও অর্ডার', 'alvina-commerce'),
        'manage_options',
        'alvina-commerce',
        'alvina_commerce_render_admin_page'
    );

    add_submenu_page(
        'alvina-commerce',
        __('Customer Storefront Preview', 'alvina-commerce'),
        __('কাস্টমার স্টোর প্রিভিউ', 'alvina-commerce'),
        'manage_options',
        'alvina-commerce-store',
        'alvina_commerce_render_store_page'
    );

    add_submenu_page(
        'alvina-commerce',
        __('Setup & Shortcodes', 'alvina-commerce'),
        __('সেটআপ ও শর্টকোড', 'alvina-commerce'),
        'manage_options',
        'alvina-commerce-help',
        'alvina_commerce_render_help_page'
    );
}
add_action('admin_menu', 'alvina_commerce_add_admin_menu');

/**
 * Render Admin Dashboard Page in WP Admin
 */
function alvina_commerce_render_admin_page() {
    $admin_url = ALVINA_COMMERCE_PLUGIN_URL . 'admin.html';
    ?>
    <div class="wrap" style="margin: 0; padding: 0;">
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; background: #15111d; color: #fff; border-bottom: 2px solid #5d3870;">
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="background: #bd70df; color: #15111d; font-weight: bold; padding: 4px 10px; border-radius: 8px; font-size: 14px;">ALVINA</span>
                <span style="font-size: 15px; font-weight: bold;">বুটিক ও অর্ডার ম্যানেজমেন্ট প্যানেল</span>
            </div>
            <div>
                <a href="<?php echo esc_url($admin_url); ?>" target="_blank" class="button button-primary" style="background: #bd70df; border-color: #bd70df; font-weight: bold;">
                    ↗ আলাদা ট্যাবে ফুলস্ক্রিন ওপেন করুন
                </a>
            </div>
        </div>
        <div style="width: 100%; height: calc(100vh - 120px); min-height: 850px; background: #100e16;">
            <iframe 
                src="<?php echo esc_url($admin_url); ?>" 
                style="width: 100%; height: 100%; border: none;"
                title="ALVINA Commerce Admin Dashboard"
            ></iframe>
        </div>
    </div>
    <?php
}

/**
 * Render Customer Store Preview Page in WP Admin
 */
function alvina_commerce_render_store_page() {
    $store_url = ALVINA_COMMERCE_PLUGIN_URL . 'alvina-wordpress-store.html';
    ?>
    <div class="wrap" style="margin: 0; padding: 0;">
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; background: #20152b; color: #fff; border-bottom: 2px solid #bd70df;">
            <div>
                <strong style="font-size: 15px;">কাস্টমার স্টোরফ্রন্ট ও ক্যাশ অন ডেলিভারি (COD) প্রিভিউ</strong>
                <p style="margin: 3px 0 0; font-size: 12px; color: #d7cddd;">যেকোনো পেজে প্রদর্শনের জন্য শর্টকোড ব্যবহার করুন: <code>[alvina_store]</code></p>
            </div>
            <div>
                <a href="<?php echo esc_url($store_url); ?>" target="_blank" class="button button-primary" style="background: #bd70df; border-color: #bd70df; font-weight: bold;">
                    ↗ সরাসরি স্টোর ওপেন করুন
                </a>
            </div>
        </div>
        <div style="width: 100%; height: calc(100vh - 120px); min-height: 850px; background: #fbf9fc;">
            <iframe 
                src="<?php echo esc_url($store_url); ?>" 
                style="width: 100%; height: 100%; border: none;"
                title="ALVINA Customer Storefront"
            ></iframe>
        </div>
    </div>
    <?php
}

/**
 * Render Help & Shortcode Guide Page in WP Admin
 */
function alvina_commerce_render_help_page() {
    ?>
    <div class="wrap" style="max-width: 900px; margin-top: 20px;">
        <h1 style="display: flex; align-items: center; gap: 8px;">
            <span class="dashicons dashicons-cart" style="font-size: 32px; width: 32px; height: 32px; color: #9034b7;"></span>
            ALVINA Commerce ওয়ার্ডপ্রেস প্লাগইন সেটআপ গাইড
        </h1>
        <div class="card" style="padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); margin-top: 20px;">
            <h2>📌 যেকোনো পেজে স্টোর প্রদর্শন করতে শর্টকোড:</h2>
            <p>আপনার সাইটের যেকোনো পেজ (যেমন: <code>Shop</code>, <code>Order</code>, বা হোমপেজ)-এ গিয়ে নিচের শর্টকোডটি বসিয়ে দিলেই সম্পূর্ণ রেসপনসিভ ড্রেস ক্যাটালগ ও ক্যাশ অন ডেলিভারি ফর্ম চলে আসবে:</p>
            <div style="background: #f4f1f7; padding: 12px 18px; border-left: 4px solid #9034b7; border-radius: 6px; font-family: monospace; font-size: 16px; font-weight: bold; margin: 15px 0;">
                [alvina_store]
            </div>

            <hr style="margin: 25px 0; border: none; border-top: 1px solid #eee;" />

            <h2>🛡️ এই প্লাগইনের বিশেষ সুবিধাসমূহ:</h2>
            <ul style="line-height: 1.8; font-size: 14px; list-style-type: disc; margin-left: 20px;">
                <li><strong>ক্যাশ অন ডেলিভারি (COD) ফর্ম:</strong> কোনো পেমেন্ট গেটওয়ে ছাড়াই সরাসরি কাস্টমারের নাম, ফোন, ঠিকানা ও সাইজ (৩৬-৫৬) সংগ্রহ।</li>
                <li><strong>অটো ডেলিভারি ফি:</strong> ঢাকা সিটির ভিতরে ৳৭০ এবং ঢাকার বাইরে ৳১৩০ স্বয়ংক্রিয়ভাবে ক্যালকুলেশন হয়।</li>
                <li><strong>১-ক্লিক হোয়াটসঅ্যাপ অর্ডার:</strong> অর্ডার সম্পূর্ণ হলে কাস্টমার সরাসরি আপনার হোয়াটসঅ্যাপ নম্বরে অর্ডার নম্বরসহ মেসেজ পাঠাতে পারে।</li>
                <li><strong>ওয়ার্ডপ্রেস এডমিন ড্যাশবোর্ড:</strong> ওয়ার্ডপ্রেসের বামপাশের মেনু থেকে <strong>"ALVINA Commerce"</strong>-এ ক্লিক করলেই সমস্ত অর্ডার ও ক্যাটালগ ম্যানেজ করা যায়।</li>
                <li><strong>লাইভ কুরিয়ার ফ্রড চেকার:</strong> Steadfast ও Pathao পার্সেল ডেলিভারি সাকসেস রেট লাইভ ভেরিফিকেশন।</li>
            </ul>
        </div>
    </div>
    <?php
}

/**
 * Shortcode [alvina_store]
 * Displays the responsive customer storefront with COD form inside any page
 */
function alvina_commerce_store_shortcode($atts) {
    $store_url = ALVINA_COMMERCE_PLUGIN_URL . 'alvina-wordpress-store.html';
    
    ob_start();
    ?>
    <div class="alvina-commerce-embed-wrapper" style="position: relative; width: 100%; min-height: 850px; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 25px rgba(0,0,0,0.06); margin: 20px 0;">
        <iframe
            src="<?php echo esc_url($store_url); ?>"
            style="width: 100%; min-height: 850px; border: none; display: block;"
            loading="lazy"
            allow="clipboard-write"
            title="ALVINA Boutique Storefront"
        ></iframe>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode('alvina_store', 'alvina_commerce_store_shortcode');

/**
 * Shortcode [alvina_admin]
 * Displays the admin dashboard inside any page for administrators
 */
function alvina_commerce_admin_shortcode($atts) {
    if (!current_user_can('manage_options')) {
        return '<p style="color: red; padding: 15px; background: #ffebeb; border-radius: 8px;">' . __('এই পেজটি দেখার জন্য আপনার অ্যাডমিন পারমিশন প্রয়োজন।', 'alvina-commerce') . '</p>';
    }

    $admin_url = ALVINA_COMMERCE_PLUGIN_URL . 'admin.html';
    
    ob_start();
    ?>
    <div class="alvina-admin-embed-wrapper" style="position: relative; width: 100%; min-height: 850px; border-radius: 16px; overflow: hidden; margin: 20px 0;">
        <iframe
            src="<?php echo esc_url($admin_url); ?>"
            style="width: 100%; min-height: 850px; border: none; display: block;"
            loading="lazy"
            title="ALVINA Admin Panel"
        ></iframe>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode('alvina_admin', 'alvina_commerce_admin_shortcode');
