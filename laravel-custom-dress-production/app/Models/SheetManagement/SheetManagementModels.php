<?php

namespace App\Models\SheetManagement;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SmGoogleAccount extends Model
{
    use SoftDeletes;

    protected $table = 'sm_google_accounts';
    protected $fillable = [
        'email', 'display_name', 'avatar_url',
        'encrypted_access_token', 'encrypted_refresh_token',
        'token_expires_at', 'scopes', 'status',
        'connected_by_user_id', 'last_used_at', 'last_error',
    ];

    protected $casts = [
        'encrypted_access_token' => 'encrypted',
        'encrypted_refresh_token' => 'encrypted',
        'scopes' => 'array',
        'token_expires_at' => 'datetime',
        'last_used_at' => 'datetime',
    ];
}

class SmSpreadsheet extends Model
{
    use SoftDeletes;

    protected $table = 'sm_spreadsheets';
    protected $fillable = [
        'google_account_id', 'google_spreadsheet_id', 'spreadsheet_url',
        'title', 'is_default_workspace', 'sync_enabled', 'sync_mode',
        'sync_status', 'last_synced_at', 'last_error',
    ];

    protected $casts = [
        'is_default_workspace' => 'boolean',
        'sync_enabled' => 'boolean',
        'last_synced_at' => 'datetime',
    ];

    public function worksheets()
    {
        return $this->hasMany(SmWorksheet::class, 'spreadsheet_id')->orderBy('sort_order');
    }
}

class SmWorksheet extends Model
{
    protected $table = 'sm_worksheets';
    protected $fillable = [
        'spreadsheet_id', 'google_sheet_tab_id', 'title',
        'dress_code', 'is_dress_code_tab', 'sort_order',
        'columns_schema', 'last_synced_at',
    ];

    protected $casts = [
        'is_dress_code_tab' => 'boolean',
        'columns_schema' => 'array',
        'last_synced_at' => 'datetime',
    ];

    public function rows()
    {
        return $this->hasMany(SmWorksheetRow::class, 'worksheet_id')->orderBy('row_number');
    }
}

class SmWorksheetRow extends Model
{
    use SoftDeletes;

    protected $table = 'sm_worksheet_rows';
    protected $fillable = [
        'worksheet_id', 'row_number', 'external_row_index',
        'cells', 'linked_order_id', 'linked_order_code',
        'source', 'sync_status', 'updated_by',
    ];

    protected $casts = [
        'cells' => 'array',
    ];
}

class SmPermission extends Model
{
    protected $table = 'sm_permissions';
    protected $fillable = [
        'spreadsheet_id', 'staff_user_id', 'actions',
        'active', 'granted_by', 'granted_at', 'revoked_by', 'revoked_at',
    ];

    protected $casts = [
        'actions' => 'array',
        'active' => 'boolean',
        'granted_at' => 'datetime',
        'revoked_at' => 'datetime',
    ];
}

class SmRowMapping extends Model
{
    protected $table = 'sm_row_mappings';
    protected $fillable = [
        'spreadsheet_id', 'worksheet_id', 'external_row_index',
        'dashboard_row_id', 'row_hash', 'last_synced_at',
    ];

    protected $casts = [
        'last_synced_at' => 'datetime',
    ];
}

class SmConflict extends Model
{
    protected $table = 'sm_conflicts';
    protected $fillable = [
        'spreadsheet_id', 'worksheet_id', 'row_id', 'row_number',
        'sheet_version', 'dashboard_version', 'conflicting_fields',
        'status', 'resolution', 'resolved_by', 'resolved_at',
    ];

    protected $casts = [
        'sheet_version' => 'array',
        'dashboard_version' => 'array',
        'conflicting_fields' => 'array',
        'resolved_at' => 'datetime',
    ];
}

class SmSyncHistory extends Model
{
    protected $table = 'sm_sync_histories';
    protected $fillable = [
        'spreadsheet_id', 'direction', 'trigger_source',
        'started_at', 'completed_at', 'created_count',
        'updated_count', 'deleted_count', 'conflict_count',
        'error_count', 'status', 'error_message', 'actor',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];
}
