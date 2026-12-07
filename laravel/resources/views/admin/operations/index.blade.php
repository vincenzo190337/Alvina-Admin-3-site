@extends('layouts.admin')

@section('page_title', 'Operations & Audit Logs')

@section('content')
<form method="POST" action="{{ route('admin.operations.tasks.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Create Operation Task</h2>
    <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <input type="text" name="title" required placeholder="Task Title" class="sm:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="All">All</option>
            <option value="Dress">Dress</option>
            <option value="Skincare">Skincare</option>
            <option value="Beauty Parlour">Beauty Parlour</option>
        </select>
        <select name="priority" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="Normal">Normal</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
        </select>
    </div>
    <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Add Task</button>
</form>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <div class="px-5 py-3 border-b border-slate-200 font-semibold text-sm text-slate-900">Recent Activity Audit Logs</div>
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Actor</th><th class="px-4 py-3">Module</th><th class="px-4 py-3">Action</th><th class="px-4 py-3">When</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($auditLogs as $log)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $log->actor_name }} ({{ $log->actor_role }})</td>
                    <td class="px-4 py-3">{{ $log->module }}</td>
                    <td class="px-4 py-3">{{ $log->action }}</td>
                    <td class="px-4 py-3 text-slate-500">{{ $log->occurred_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No audit entries yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
