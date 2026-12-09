# ALVINA — Custom Dress Production Management System (Laravel 11 Package)

Drop-in Laravel 11 backend package implementing the complete **Orders -> Custom Dress Production** module with strict **13 flat internal pages** (no nested sidebar submenus).

## Included Files
- `database/migrations/2026_12_07_000001_create_custom_dress_production_tables.php` — 17 normalized tables with foreign keys, composite indexes, soft deletes, snapshot piece rates, and idempotency keys.
- `app/Models/CustomDress/*.php` — 16 Eloquent models with typed casts and relationships.
- `app/Http/Requests/CustomDress/*.php` — Form Request validation classes.
- `app/Policies/CustomDressProductionPolicy.php` — Laravel Gates & Spatie Permission registrations for all 28 granular `cdp.*` permissions.
- `app/Services/CustomDress/`:
  - `ProductionWorkflowService.php` — Multi-design Order Book CRUD, partial Karigor assignment/receiving, Tailor receiving (enforces cannot exceed Karigor accepted pieces), Quality Check & rework, and automated direct Cost Margin tracking.
  - `FinanceLedgerService.php` — Atomic Karigor & Tailor payouts with idempotency, due-balance lock checks, and ALVINA Finance `Expense` table posting.
  - `AutomaticBillingService.php` — Enforces QC-passed gate, Manual Customer Address confirmation gate, duplicate invoice lock, delivery fee zone calculation, and ALVINA core `Order` synchronization.
  - `CourierBridgeService.php` — Courier booking & tracking updates requiring confirmed address + final invoice (stops at `Dispatched`, never auto-marks `Delivered`).
  - `GoogleSheetImportService.php` — BD phone normalization (`+880`/`880`/`01...`), duplicate order detection, and `custom_dress_import_logs` audit logging.
- `app/Http/Controllers/CustomDress/` — Exactly 13 flat controllers mapping 1:1 to the 13 pages (`OrderBookController`, `DesignCatalogController`, `ProductionController`, `KarigorManagementController`, `TailoringController`, `TailorManagementController`, `QualityCheckController`, `ReadyToShipController`, `CustomerLookupController`, `AutomaticBillingController`, `ProductionCostsController`, `ReportsController`, `SettingsController`).
- `routes/custom_dress_production.php` — Flat routes mounted inside `/admin/orders/custom-dress-production`.
- `database/seeders/CustomDressProductionSeeder.php` — Seeds permissions, workflow settings, Design Catalog (`A01 SBDN`, `VS-SEA-GREEN`, `A03 SBDN-MG`, `A03 SBDN-BK`, `A40 SBDN`, `A55`), Karigors, and Tailors.
- `tests/Feature/CustomDressProductionTest.php` — End-to-end PHPUnit feature test verifying partial production/tailoring, Karigor-before-Tailor guard, payouts, QC, billing, courier dispatch, cost margin, and sheet import.

## Integration Steps for Your Existing Laravel 11 Repo
1. Copy the folders inside `laravel-custom-dress-production/` (`app/`, `database/`, `routes/`, `tests/`) into your Laravel 11 project root.
2. Include the flat routes file inside `routes/web.php` or `bootstrap/app.php`:
   ```php
   require base_path('routes/custom_dress_production.php');
   ```
3. Register Gates inside `App\Providers\AppServiceProvider::boot()`:
   ```php
   \App\Policies\CustomDressProductionPolicy::registerGates();
   ```
4. Run migrations & seed initial Design Catalog / Artisan accounts / Permissions:
   ```bash
   php artisan migrate
   php artisan db:seed --class=CustomDressProductionSeeder
   php artisan test --filter=CustomDressProductionTest
   php artisan test --filter=SheetManagementAndAiOrderTest
   ```

## Part A & B Upgrade — Sheet Management & AI Order (2026-12-08)
- `database/migrations/2026_12_08_000001_create_sheet_management_and_ai_order_tables.php` — Adds `sm_google_accounts`, `sm_spreadsheets`, `sm_worksheets`, `sm_worksheet_rows`, `sm_permissions`, `sm_row_mappings`, `sm_conflicts`, `sm_sync_histories`, `sm_settings`, `ai_order_sessions`, `ai_order_audit_logs`, and `ai_order_settings`.
- `app/Models/SheetManagement/SheetManagementModels.php` & `app/Models/AiOrder/AiOrderModels.php` — Eloquent models with encrypted OAuth tokens and JSON casts.
- `app/Services/SheetManagement/GoogleSheetsSyncService.php` — Two-way Google Sheets v4 sync with row mapping and conflict detection.
- `app/Services/AiOrder/AiOrderExtractionService.php` — Gemini structured JSON extraction and idempotent billing with duplicate invoice lock.
- `app/Policies/SheetManagementPolicy.php` — Per-spreadsheet staff access control & instant revocation.
- `app/Jobs/SyncConnectedSpreadsheetJob.php` & `app/Console/Commands/RunScheduledSheetSyncCommand.php` — Scheduled background sync (`alvina:sheets-sync`).
- `routes/sheet_management.php` (11 strictly flat routes) & `routes/ai_order.php`.

