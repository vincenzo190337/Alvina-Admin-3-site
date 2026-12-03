# ALVINA Women's Collection — Production Laravel 11 Backend Suite

Complete Laravel 11 (PHP 8.3) backend implementation mirroring every API contract, permission key, AES-256-GCM backup/restore guard, Founder-only Danger Zone, 2FA/session revocation engine, External API v1 sync, and domain module in the ALVINA ERP.

## Directory Structure

- `bootstrap/app.php` — Laravel 11 application configuration and middleware aliases
- `database/migrations/` — 4 relational migrations covering Core ERP, Finance/HR/Beauty Parlour, Integrations/Webhooks, and Settings/Backups/Security
- `app/Models/` — 12 Eloquent models (`SystemSetting`, `BackupRecord`, `BackupAuditLog`, `SecuritySession`, `SecurityEventLog`, `StorageTargetConfig`, `Order`, `Product`, `Customer`, `BeautyBooking`, `IntegrationProvider`, `ApiKeyRecord`)
- `app/Services/` — AES-256-GCM `EncryptionService`, `BackupRestoreService`, `SecurityPolicyService`, `IntegrationGatewayService`, `StoreSyncService`
- `app/Http/Middleware/` — `CheckAdminPermission`, `FounderOnlyMiddleware`, `EnforceMaintenanceMode`, `AuthenticateApiV1Token`
- `app/Http/Requests/` — FormRequest validation for Settings, Production Restore, Founder Danger Zone, and Credentials Update
- `app/Http/Controllers/Api/` — Dedicated REST controllers (`SettingsController`, `BackupController`, `SecurityController`, `SystemController`, `IntegrationsController`, `ExternalV1Controller`, `OrderController`, `ProductController`, `CustomerController`, `BeautyParlourController`, `FinanceController`, `HrStaffController`)
- `routes/api.php`, `routes/web.php`, `routes/console.php` — Full API routing + scheduled automated daily/weekly/monthly backup & storage quota threshold checks

## Deployment Quick Start

```bash
cp .env.example .env
composer install --no-dev --optimize-autoloader
php artisan key:generate
php artisan migrate --force
php artisan storage:link
php artisan schedule:work
```
