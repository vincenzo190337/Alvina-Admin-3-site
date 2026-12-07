# ALVINA Commerce & Beauty Parlour Platform

Complete Laravel 11 + Livewire 3 + Tailwind CSS 4 + MySQL 8 application covering:

- **Storefront**: Isolated Dress Collection, Skincare, and Beauty Parlour pages, dynamic Landing Pages (`/p/{slug}`), shopping bag, Dhaka `৳80` / Sub-Dhaka `৳100` / Outside Dhaka `৳150` delivery calculation (`6–7 days` processing), coupon & loyalty (`100 points = ৳50`) checkout, order tracking, and OTP-verified customer accounts.
- **Admin Dashboard (`/admin`, 18-Menu Deep Tree)**: Orders & Two-Way Exchanges, Abandoned Carts, Dress & Skincare Inventory Ledger, Categories & Collections, Customer Reviews, CRM & Blocklist, 7 Bangladesh Couriers + Live BD Courier Fraud Check (`<60%` risk threshold), Finance & Double-Entry Accounting, Beauty Parlour Bookings/Services/Artists/Slots/Gallery, Marketing & Coupons, Landing Pages V2 Builder & Code Importer, Real Media Gallery Picker, Staff & HR, Operations/Notifications/Audit Logs, Integrations & API Tokens, and 10-Tab Canonical Settings (with 7 optional modules OFF by default).

## Production & Shared-Hosting Installation

1. Build frontend CSS & JS assets locally (or on server if Node is available):
   ```bash
   npm install && npm run build
   ```
   Install PHP dependencies:
   ```bash
   composer install --no-dev --optimize-autoloader
   ```
2. Upload the contents of `laravel/` (including compiled `public/build/` and `vendor/` if on shared hosting without SSH) to your PHP `^8.2` server webroot (`htdocs` or `public_html`), or point your domain directly to `laravel/public/`.
3. Copy `.env.example` to `.env` and set `APP_URL`, `DB_*` MySQL 8 credentials, `MAIL_*`, and any courier/payment/API keys you plan to enable.
4. Generate an application encryption key:
   ```bash
   php artisan key:generate
   ```
5. Run database migrations and seed non-credential ALVINA defaults:
   ```bash
   php artisan migrate --force
   php artisan db:seed --force
   ```
6. Link public media storage:
   ```bash
   php artisan storage:link
   ```
7. Create your first Administrator account interactively (no default password exists in code):
   ```bash
   php artisan admin:create
   ```
8. Optimize Laravel configuration, routes, and views for production:
   ```bash
   php artisan optimize
   ```
9. Configure a 1-minute cron job for automated backups and queue processing:
   ```cron
   * * * * * cd /path/to/laravel && php artisan schedule:run >> /dev/null 2>&1
   ```
10. Sign in at `/admin/login`.

For step-by-step MySQL setup instructions in Bengali, see [DATABASE-SETUP.md](DATABASE-SETUP.md).
