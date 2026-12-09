<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BeautyFacilityCareRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'record_kind' => ['required', 'in:cleaning_task,cleaning_schedule,sterilization,equipment,maintenance,incident,inspection'],
            'title' => ['nullable', 'string', 'max:180'],
            'area_name' => ['nullable', 'string', 'max:120'],
            'frequency' => ['nullable', 'in:Daily,Weekly,Monthly'],
            'target_area' => ['nullable', 'in:Room,Chair,Equipment,Lobby,Washroom'],
            'equipment_id' => ['nullable', 'integer', 'exists:beauty_equipment,id'],
            'severity' => ['nullable', 'in:Low,Medium,High,Critical'],
            'status' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:1500'],
        ];
    }
}
