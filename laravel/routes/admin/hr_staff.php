<?php

use App\Http\Controllers\Admin\AdminHrController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/hr', [AdminHrController::class, 'index'])->name('hr.index');
    Route::get('/hr/overview', [AdminHrController::class, 'overview'])->name('hr.overview');
    Route::get('/hr/staff', [AdminHrController::class, 'staffDirectory'])->name('hr.staff');
    Route::post('/hr/staff', [AdminHrController::class, 'storeStaff'])->name('hr.staff.store');
    Route::get('/hr/recruitment', [AdminHrController::class, 'recruitment'])->name('hr.recruitment');
    Route::post('/hr/recruitment', [AdminHrController::class, 'storeRecruitmentNote'])->name('hr.recruitment.store');
    Route::get('/hr/roles-permissions', [AdminHrController::class, 'rolesPermissions'])->name('hr.roles');
    Route::post('/hr/roles-permissions', [AdminHrController::class, 'savePermissions'])->name('hr.roles.save');
    Route::get('/hr/attendance', [AdminHrController::class, 'attendance'])->name('hr.attendance');
    Route::post('/hr/attendance', [AdminHrController::class, 'recordAttendance'])->name('hr.attendance.store');
    Route::get('/hr/leaves', [AdminHrController::class, 'leaves'])->name('hr.leaves');
    Route::post('/hr/leaves', [AdminHrController::class, 'storeLeave'])->name('hr.leaves.store');
    Route::patch('/hr/leaves/{leave}', [AdminHrController::class, 'decideLeave'])->name('hr.leaves.decide');
    Route::get('/hr/shifts', [AdminHrController::class, 'shifts'])->name('hr.shifts');
    Route::post('/hr/shifts', [AdminHrController::class, 'storeShift'])->name('hr.shifts.store');
    Route::get('/hr/payroll', [AdminHrController::class, 'payroll'])->name('hr.payroll');
    Route::post('/hr/payroll', [AdminHrController::class, 'generatePayroll'])->name('hr.payroll.store');
    Route::post('/hr/payroll/{payroll}/pay', [AdminHrController::class, 'markPayrollPaid'])->name('hr.payroll.pay');
    Route::get('/hr/commissions', [AdminHrController::class, 'commissions'])->name('hr.commissions');
    Route::get('/hr/performance-training', [AdminHrController::class, 'performanceTraining'])->name('hr.performance');
    Route::get('/hr/documents-ess', [AdminHrController::class, 'documentsEss'])->name('hr.documents');
    Route::get('/hr/activity-reports', [AdminHrController::class, 'activityReports'])->name('hr.reports');
    Route::get('/hr/staff/{staff}', [AdminHrController::class, 'showStaff'])->name('hr.staff.show');
    Route::patch('/hr/staff/{staff}', [AdminHrController::class, 'updateStaff'])->name('hr.staff.update');
    Route::post('/hr/staff/{staff}/status', [AdminHrController::class, 'toggleStaffStatus'])->name('hr.staff.status');
    Route::post('/hr/staff/{staff}/reset-password', [AdminHrController::class, 'resetStaffPassword'])->name('hr.staff.reset-password');
});
