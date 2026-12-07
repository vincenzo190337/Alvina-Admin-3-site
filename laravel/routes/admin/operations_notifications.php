<?php

use App\Http\Controllers\Admin\AdminOperationsController;
use Illuminate\Support\Facades\Route;

Route::middleware(['admin.guard', 'maintenance.guard:admin'])->group(function (): void {
    Route::get('/operations', [AdminOperationsController::class, 'index'])->name('operations.index');
    Route::get('/operations/tasks', [AdminOperationsController::class, 'tasks'])->name('operations.tasks');
    Route::post('/operations/tasks', [AdminOperationsController::class, 'storeTask'])->name('operations.tasks.store');
    Route::patch('/operations/tasks/{task}/status', [AdminOperationsController::class, 'updateTaskStatus'])->name('operations.tasks.status');
    Route::delete('/operations/tasks/{task}', [AdminOperationsController::class, 'destroyTask'])->name('operations.tasks.destroy');
    Route::get('/operations/approvals', [AdminOperationsController::class, 'approvals'])->name('operations.approvals');
    Route::post('/operations/approvals/{id}/decide', [AdminOperationsController::class, 'decideApproval'])->name('operations.approvals.decide');
    Route::get('/operations/tickets', [AdminOperationsController::class, 'tickets'])->name('operations.tickets');
    Route::post('/operations/tickets', [AdminOperationsController::class, 'storeTicket'])->name('operations.tickets.store');
    Route::patch('/operations/tickets/{ticket}', [AdminOperationsController::class, 'updateTicket'])->name('operations.tickets.update');
    Route::get('/operations/audit-logs', [AdminOperationsController::class, 'auditLogs'])->name('operations.audit-logs');

    Route::get('/notifications', [AdminOperationsController::class, 'notifications'])->name('notifications.index');
    Route::post('/notifications/read-all', [AdminOperationsController::class, 'markAllNotificationsRead'])->name('notifications.read-all');
    Route::post('/notifications/{notification}/read', [AdminOperationsController::class, 'markNotificationRead'])->name('notifications.read');
    Route::get('/notifications/templates', [AdminOperationsController::class, 'templates'])->name('notifications.templates');
    Route::post('/notifications/templates', [AdminOperationsController::class, 'saveTemplate'])->name('notifications.templates.save');
    Route::get('/notifications/customer-alerts', [AdminOperationsController::class, 'customerAlerts'])->name('notifications.alerts');
});
