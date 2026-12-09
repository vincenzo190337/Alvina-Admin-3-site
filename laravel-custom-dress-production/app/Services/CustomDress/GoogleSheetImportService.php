<?php

namespace App\Services\CustomDress;

use App\Models\CustomDress\CustomDressDesign;
use App\Models\CustomDress\CustomDressImportLog;
use App\Models\CustomDress\CustomDressOrder;
use App\Models\CustomDress\CustomDressOrderItem;
use App\Models\CustomDress\CustomDressSetting;
use Illuminate\Support\Facades\DB;

class GoogleSheetImportService
{
    public static function normalizeBdPhone(?string $raw): string
    {
        $digits = preg_replace('/\D+/', '', (string) $raw);
        if (str_starts_with($digits, '880') && strlen($digits) >= 13) {
            $digits = '0' . substr($digits, 3);
        } elseif (str_starts_with($digits, '88') && strlen($digits) >= 12) {
            $digits = substr($digits, 2);
        } elseif (strlen($digits) === 10 && str_starts_with($digits, '1')) {
            $digits = '0' . $digits;
        }
        return substr($digits, 0, 15);
    }

    public function importRows(string $fileName, array $rows, ?int $userId = null): array
    {
        return DB::transaction(function () use ($fileName, $rows, $userId) {
            $settings = CustomDressSetting::first();
            $imported = 0;
            $skipped = 0;
            $errorRows = [];
            $designs = CustomDressDesign::all()->keyBy(fn ($d) => strtoupper(trim($d->design_code)));

            foreach ($rows as $idx => $row) {
                $phone = self::normalizeBdPhone($row['phone'] ?? $row['customer_phone'] ?? '');
                $customerName = trim((string) ($row['customer_name'] ?? ''));
                $designCode = strtoupper(trim((string) ($row['design_code'] ?? '')));
                $qty = max(1, (int) ($row['quantity'] ?? 1));

                if ($customerName === '' || strlen($phone) < 10 || $designCode === '') {
                    $errorRows[] = ['row' => $idx + 1, 'reason' => 'Missing customer name, valid phone, or design code'];
                    continue;
                }

                $orderDate = !empty($row['order_date']) ? date('Y-m-d', strtotime((string) $row['order_date'])) : now()->toDateString();

                // Duplicate guard: same normalized phone + design + date
                $duplicateExists = CustomDressOrder::where('customer_phone', $phone)
                    ->whereDate('order_date', $orderDate)
                    ->whereHas('items', fn ($q) => $q->where('design_code', $designCode))
                    ->exists();

                if ($duplicateExists) {
                    $skipped++;
                    continue;
                }

                $design = $designs->get($designCode);
                $unitPrice = (float) ($row['unit_price'] ?? $design?->default_selling_price ?? 3500);
                $lineTotal = round($unitPrice * $qty, 2);
                $orderCode = ($settings?->order_prefix ?? 'CDP-') . now()->format('Ymd') . '-' . str_pad((string) (CustomDressOrder::withTrashed()->count() + 1), 4, '0', STR_PAD_LEFT);

                $isRepeatPhone = CustomDressOrder::where('customer_phone', $phone)->exists();
                $allowedSources = ['Facebook Page', 'Website', 'WhatsApp', 'Manual'];
                $source = in_array($row['order_source'] ?? '', $allowedSources, true) ? $row['order_source'] : 'Manual';

                $order = CustomDressOrder::create([
                    'order_code' => $orderCode,
                    'order_date' => $orderDate,
                    'order_source' => $source,
                    'customer_name' => $customerName,
                    'customer_phone' => $phone,
                    'confirmed_full_address' => trim((string) ($row['address'] ?? '')) ?: null,
                    'address_confirmed_at' => !empty($row['address']) ? now() : null,
                    'priority' => in_array($row['priority'] ?? '', ['Normal', 'Urgent', 'VIP'], true) ? $row['priority'] : 'Normal',
                    'total_quantity' => $qty,
                    'subtotal' => $lineTotal,
                    'grand_total' => $lineTotal,
                    'due_amount' => $lineTotal,
                    'status' => 'Confirmed',
                    'is_duplicate_phone' => $isRepeatPhone,
                    'notes' => $row['notes'] ?? null,
                    'created_by' => $userId,
                ]);

                CustomDressOrderItem::create([
                    'order_id' => $order->id,
                    'design_id' => $design?->id,
                    'design_code' => $designCode,
                    'design_name' => $design?->design_name ?? ($row['design_name'] ?? $designCode),
                    'image_url' => $design?->image_url,
                    'quantity' => $qty,
                    'dress_size' => $row['dress_size'] ?? '38',
                    'pant_size' => $row['pant_size'] ?? 'Straight Pant',
                    'pant_length' => $row['pant_length'] ?? '38"',
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                    'material_cost_per_piece' => $design?->default_material_cost ?? ($settings?->default_material_cost ?? 1200),
                    'karigor_rate_snapshot' => $design?->default_karigor_rate ?? ($settings?->default_karigor_rate ?? 450),
                    'tailor_rate_snapshot' => $design?->default_tailor_rate ?? ($settings?->default_tailor_rate ?? 350),
                    'item_status' => 'Confirmed',
                ]);

                $imported++;
            }

            $log = CustomDressImportLog::create([
                'file_name' => $fileName,
                'total_rows' => count($rows),
                'imported_count' => $imported,
                'skipped_duplicates' => $skipped,
                'error_rows' => $errorRows,
                'imported_by' => $userId,
            ]);

            return [
                'log' => $log,
                'imported_count' => $imported,
                'skipped_duplicates' => $skipped,
                'error_rows' => $errorRows,
            ];
        });
    }
}
