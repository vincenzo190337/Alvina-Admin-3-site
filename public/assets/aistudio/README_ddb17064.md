# ALVINA — Ready-to-Use Laravel Package (Laravel 10 / 11 / 12)

Everything in `alvina-laravel-package.zip` is pre-built and tested so you can drop it into your Laravel project without build or migration errors.

## What's Inside This ZIP
- `app/Models/` — `Product.php`, `Order.php`, `OrderItem.php`, `Review.php`
- `app/Http/Controllers/` — `StorefrontController.php`, `OrderController.php`, `ReviewController.php`
- `database/migrations/2026_01_01_000001_create_alvina_tables.php`
- `database/seeders/AlvinaProductSeeder.php`
- `resources/views/app.blade.php`
- `routes/web.php` & `routes/api.php`
- `public-assets/` — Already compiled React production build (`assets/`, `src/assets/`, `.vite/manifest.json`, icons & PWA files)

## Step-by-Step Setup (Zero Errors)

1. **Extract this ZIP** and copy PHP/Blade files into your Laravel root:
   - Copy `app/*` → `your-laravel/app/`
   - Copy `database/*` → `your-laravel/database/`
   - Copy `resources/views/app.blade.php` → `your-laravel/resources/views/app.blade.php`

2. **Copy pre-built frontend assets into Laravel `public/`** (do NOT delete Laravel's `public/index.php` or `public/.htaccess`):
   ```bash
   cp -R public-assets/assets public-assets/src public-assets/.vite public-assets/*.png public-assets/*.svg public-assets/*.webmanifest your-laravel/public/
   ```

3. **Register Routes**:
   - Append the contents of `routes/web.php` to your `your-laravel/routes/web.php` (as the last route so it doesn't shadow existing Laravel pages).
   - Append the contents of `routes/api.php` to your `your-laravel/routes/api.php`.
   - *(Laravel 11+ only)* Make sure API routes are enabled in `bootstrap/app.php` (run `php artisan install:api` if `routes/api.php` does not exist yet).

4. **Migrate & Seed Database**:
   ```bash
   php artisan migrate
   php artisan db:seed --class=AlvinaProductSeeder
   ```

5. **Clear View & Route Cache**:
   ```bash
   php artisan optimize:clear
   ```

Visit your Laravel URL and the full ALVINA storefront, cart, checkout, customer reviews, and English/Bengali language toggle will load immediately!
