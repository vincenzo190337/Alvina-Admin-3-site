@extends('layouts.admin')
@section('page_title', 'Operations Tasks')
@section('breadcrumbs', 'Operations / Tasks')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.operations.tasks.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Task</h2>
        <input type="text" name="title" required placeholder="Task Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <select name="assignee_staff_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Unassigned</option>
            @foreach($staff as $member)
                <option value="{{ $member->id }}">{{ $member->name }}</option>
            @endforeach
        </select>
        <div class="grid grid-cols-2 gap-2">
            <select name="priority" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                @foreach(['Low','Normal','High','Urgent'] as $prio)
                    <option value="{{ $prio }}" @selected($prio === 'Normal')>{{ $prio }}</option>
                @endforeach
            </select>
            <input type="date" name="due_date" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <textarea name="notes" rows="2" placeholder="Notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Assign Task</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Task</th><th class="px-4 py-3">Assignee</th><th class="px-4 py-3">Priority</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($tasks as $task)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $task->title }}<div class="text-xs text-slate-500">{{ $task->division }}</div></td>
                        <td class="px-4 py-3">{{ $task->assignee?->name ?? 'Unassigned' }}</td>
                        <td class="px-4 py-3">{{ $task->priority }}</td>
                        <td class="px-4 py-3">{{ $task->status }}</td>
                        <td class="px-4 py-3 text-right space-x-1">
                            <form method="POST" action="{{ route('admin.operations.tasks.status', $task) }}" class="inline-flex gap-1">
                                @csrf
                                @method('PATCH')
                                <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                    @foreach(['Pending','In Progress','Completed'] as $st)
                                        <option value="{{ $st }}" @selected($task->status === $st)>{{ $st }}</option>
                                    @endforeach
                                </select>
                                <button type="submit" class="btn-alvina px-2 py-1 rounded text-xs font-semibold">Save</button>
                            </form>
                            <form method="POST" action="{{ route('admin.operations.tasks.destroy', $task) }}" class="inline">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-2 py-1 rounded border border-rose-300 text-rose-700 text-xs">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No tasks assigned yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $tasks->links() }}</div>
    </div>
</div>
@endsection
