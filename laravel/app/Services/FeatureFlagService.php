<?php

namespace App\Services;

use App\Models\SystemSetting;

class FeatureFlagService
{
    public const OPTIONAL_MODULES = [
        'showroom_pos' => false,
        'loyalty' => false,
        'referrals' => false,
        'multi_store' => false,
        'accounting' => false,
        'purchases_suppliers' => false,
        'api_webhooks' => false,
    ];

    public function all(): array
    {
        $saved = SystemSetting::where('key', 'feature_flags')->value('value');
        if (! is_array($saved)) {
            return self::OPTIONAL_MODULES;
        }

        $flags = self::OPTIONAL_MODULES;
        foreach (self::OPTIONAL_MODULES as $key => $default) {
            if (array_key_exists($key, $saved)) {
                $flags[$key] = (bool) $saved[$key];
            }
        }

        return $flags;
    }

    public function isEnabled(string $module): bool
    {
        $flags = $this->all();

        return (bool) ($flags[$module] ?? false);
    }

    public function setModules(array $patch, string $updatedBy = 'Admin'): array
    {
        $current = $this->all();
        foreach (self::OPTIONAL_MODULES as $key => $default) {
            if (array_key_exists($key, $patch)) {
                $current[$key] = filter_var($patch[$key], FILTER_VALIDATE_BOOLEAN);
            }
        }

        $setting = SystemSetting::firstOrNew(['key' => 'feature_flags']);
        $setting->section = 'system';
        $setting->previous_snapshot = $setting->value;
        $setting->value = $current;
        $setting->updated_by = $updatedBy;
        $setting->save();

        return $current;
    }
}
