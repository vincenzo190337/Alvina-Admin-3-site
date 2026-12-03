<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class HrStaffController extends Controller
{
    public function index(): JsonResponse
    {
        $staff = DB::table('staff_members')
            ->select(['id', 'employee_id', 'name', 'email', 'phone', 'role', 'department', 'designation', 'employment_type', 'granted_permissions', 'status', 'created_at'])
            ->orderByDesc('id')
            ->get();

        return response()->json(['staff' => $staff]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'employee_id' => ['required', 'string', 'max:40', 'unique:staff_members,employee_id'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'unique:staff_members,email'],
            'role' => ['required', 'string', 'max:60'],
            'department' => ['nullable', 'string', 'max:80'],
            'granted_permissions' => ['nullable', 'array'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $id = DB::table('staff_members')->insertGetId([
            'employee_id' => $data['employee_id'],
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $data['role'],
            'department' => $data['department'] ?? 'Operations',
            'granted_permissions' => json_encode($data['granted_permissions'] ?? []),
            'status' => 'Active',
            'password_hash' => Hash::make($data['password']),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json(['ok' => true, 'id' => $id], 201);
    }
}
