<?php

return [
    'backup' => [
        'disk' => env('ALVINA_BACKUP_DISK', 'private_backups'),
        'quota_mb' => (int) env('ALVINA_BACKUP_QUOTA_MB', 2048),
        'encryption_key' => env('ALVINA_BACKUP_ENCRYPTION_KEY', ''),
    ],

    'steadfast' => [
        'url' => env('STEADFAST_API_URL', ''),
        'api_key' => env('STEADFAST_API_KEY', ''),
        'secret_key' => env('STEADFAST_SECRET_KEY', ''),
    ],

    'pathao' => [
        'url' => env('PATHAO_API_URL', ''),
        'client_id' => env('PATHAO_CLIENT_ID', ''),
        'client_secret' => env('PATHAO_CLIENT_SECRET', ''),
        'username' => env('PATHAO_USERNAME', ''),
        'password' => env('PATHAO_PASSWORD', ''),
    ],

    'redx' => [
        'url' => env('REDX_API_URL', ''),
        'token' => env('REDX_API_TOKEN', ''),
    ],

    'ecourier' => [
        'url' => env('ECOURIER_API_URL', ''),
        'api_key' => env('ECOURIER_API_KEY', ''),
        'api_secret' => env('ECOURIER_API_SECRET', ''),
        'user_id' => env('ECOURIER_USER_ID', ''),
    ],

    'paperfly' => [
        'url' => env('PAPERFLY_API_URL', ''),
        'username' => env('PAPERFLY_USERNAME', ''),
        'password' => env('PAPERFLY_PASSWORD', ''),
        'api_key' => env('PAPERFLY_API_KEY', ''),
    ],

    'sslcommerz' => [
        'store_id' => env('SSLCOMMERZ_STORE_ID', ''),
        'store_password' => env('SSLCOMMERZ_STORE_PASSWORD', ''),
        'sandbox' => (bool) env('SSLCOMMERZ_SANDBOX', false),
    ],

    'bkash' => [
        'app_key' => env('BKASH_APP_KEY', ''),
        'app_secret' => env('BKASH_APP_SECRET', ''),
        'username' => env('BKASH_USERNAME', ''),
        'password' => env('BKASH_PASSWORD', ''),
        'sandbox' => (bool) env('BKASH_SANDBOX', false),
    ],

    'nagad' => [
        'merchant_id' => env('NAGAD_MERCHANT_ID', ''),
        'public_key' => env('NAGAD_PUBLIC_KEY', ''),
        'private_key' => env('NAGAD_PRIVATE_KEY', ''),
        'sandbox' => (bool) env('NAGAD_SANDBOX', false),
    ],

    'sms' => [
        'url' => env('SMS_PROVIDER_URL', ''),
        'api_key' => env('SMS_API_KEY', ''),
        'sender_id' => env('SMS_SENDER_ID', ''),
    ],

    'whatsapp' => [
        'token' => env('WHATSAPP_BUSINESS_TOKEN', ''),
        'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID', ''),
        'webhook_secret' => env('WHATSAPP_WEBHOOK_SECRET', ''),
    ],

    'bd_courier' => [
        'api_key' => env('BD_COURIER_FRAUD_API_KEY', ''),
    ],

    'ai_support' => [
        'api_key' => env('AI_SUPPORT_API_KEY', ''),
        'model' => env('AI_SUPPORT_MODEL', ''),
    ],

    'google_drive' => [
        'client_id' => env('GOOGLE_DRIVE_CLIENT_ID', ''),
        'client_secret' => env('GOOGLE_DRIVE_CLIENT_SECRET', ''),
        'refresh_token' => env('GOOGLE_DRIVE_REFRESH_TOKEN', ''),
        'folder_id' => env('GOOGLE_DRIVE_FOLDER_ID', ''),
    ],
];
