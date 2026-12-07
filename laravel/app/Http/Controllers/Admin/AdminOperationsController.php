<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityAuditLog;
use App\Models\CustomerAlert;
use App\Models\NotificationRecord;
use App\Models\NotificationTemplate;
use App\Models\OperationTask;
use App\Models\Order;
use App\Models\StaffMember;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminOperationsController extends Controller
{
    public function index()
    {
        return view('admin.operations.index', [
            'tasks' => OperationTask::with('assignee')->latest()->paginate(25),
            'staff' => StaffMember::where('status', 'Active')->orderBy('name')->get(),
            'auditLogs' => ActivityAuditLog::orderByDesc('occurred_at')->take(50)->get(),
            'notifications' => NotificationRecord::latest()->take(40)->get(),
        ]);
    }

    public function tasks()
    {
        return view('admin.operations.tasks', [
            'tasks' => OperationTask::with('assignee')->latest()->paginate(25),
            'staff' => StaffMember::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function destroyTask(OperationTask $task)
    {
        $task->delete();

        return back()->with('success', 'Task removed.');
    }

    public function approvals()
    {
        return view('admin.operations.approvals', [
            'pendingOrders' => Order::whereIn('status', ['Pending Cancel', 'Exchange Requested', 'On Hold'])->latest()->take(30)->get(),
            'cashierSessions' => SystemSetting::where('key', 'pos_cashier_sessions')->value('value')['sessions'] ?? [],
        ]);
    }

    public function decideApproval(Request $request, int $id)
    {
        $data = $request->validate(['decision' => ['required', 'in:approve,reject']]);
        $order = Order::find($id);
        if ($order) {
            $order->update(['status' => $data['decision'] === 'approve' ? 'Confirmed' : 'Cancelled']);
        }

        return back()->with('success', 'Approval decision applied.');
    }

    public function tickets()
    {
        return view('admin.operations.tickets', [
            'tickets' => SupportTicket::with('customer')->latest()->paginate(25),
        ]);
    }

    public function storeTicket(Request $request)
    {
        $data = $request->validate([
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'channel' => ['required', 'in:Web,Phone,Facebook,Instagram,WhatsApp'],
            'subject' => ['required', 'string', 'max:200'],
            'message' => ['required', 'string', 'max:1500'],
        ]);

        SupportTicket::create([
            'ticket_no' => 'TKT-' . strtoupper(Str::random(7)),
            'customer_phone' => $data['customer_phone'] ?? null,
            'channel' => $data['channel'],
            'subject' => $data['subject'],
            'messages' => [[
                'sender' => $request->user()?->name ?? 'Agent',
                'text' => $data['message'],
                'sent_at' => now()->toIso8601String(),
            ]],
            'status' => 'Open',
        ]);

        return back()->with('success', 'Support ticket logged.');
    }

    public function updateTicket(Request $request, SupportTicket $ticket)
    {
        $data = $request->validate([
            'status' => ['required', 'in:Open,In Progress,Answered,Closed'],
            'reply' => ['nullable', 'string', 'max:1500'],
        ]);

        $messages = is_array($ticket->messages) ? $ticket->messages : [];
        if (! empty($data['reply'])) {
            $messages[] = [
                'sender' => $request->user()?->name ?? 'Admin',
                'text' => $data['reply'],
                'sent_at' => now()->toIso8601String(),
            ];
        }

        $ticket->update([
            'status' => $data['status'],
            'messages' => $messages,
        ]);

        return back()->with('success', "Ticket {$ticket->ticket_no} updated.");
    }

    public function auditLogs()
    {
        return view('admin.operations.audit-logs', [
            'auditLogs' => ActivityAuditLog::orderByDesc('occurred_at')->paginate(40),
        ]);
    }

    public function notifications()
    {
        return view('admin.operations.notifications', [
            'notifications' => NotificationRecord::latest()->paginate(35),
        ]);
    }

    public function markAllNotificationsRead()
    {
        NotificationRecord::where('status', '!=', 'Read')->update(['status' => 'Read', 'read_at' => now()]);

        return back()->with('success', 'All notifications marked read.');
    }

    public function templates()
    {
        return view('admin.operations.notification-templates', [
            'templates' => NotificationTemplate::orderBy('event_key')->get(),
        ]);
    }

    public function saveTemplate(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:60'],
            'name' => ['required', 'string', 'max:140'],
            'channel' => ['required', 'in:sms,whatsapp,email,in_app'],
            'event_key' => ['required', 'string', 'max:80'],
            'subject' => ['nullable', 'string', 'max:200'],
            'body_en' => ['required', 'string', 'max:2000'],
            'body_bn' => ['nullable', 'string', 'max:2000'],
        ]);

        NotificationTemplate::updateOrCreate(
            ['code' => $data['code']],
            array_merge($data, ['is_active' => true])
        );

        return back()->with('success', 'Notification template saved.');
    }

    public function customerAlerts()
    {
        return view('admin.operations.customer-alerts', [
            'alerts' => CustomerAlert::with(['customer', 'template'])->latest()->paginate(30),
        ]);
    }

    public function storeTask(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'division' => ['required', 'in:All,Dress,Skincare,Beauty Parlour'],
            'assignee_staff_id' => ['nullable', 'integer', 'exists:staff_members,id'],
            'priority' => ['required', 'in:Low,Normal,High,Urgent'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        OperationTask::create($data);

        return back()->with('success', 'Operation task created.');
    }

    public function updateTaskStatus(Request $request, OperationTask $task)
    {
        $data = $request->validate(['status' => ['required', 'in:Pending,In Progress,Completed']]);
        $task->update(['status' => $data['status']]);

        return back()->with('success', 'Task status updated.');
    }

    public function markNotificationRead(NotificationRecord $notification)
    {
        $notification->update(['status' => 'Read', 'read_at' => now()]);

        return back();
    }
}
