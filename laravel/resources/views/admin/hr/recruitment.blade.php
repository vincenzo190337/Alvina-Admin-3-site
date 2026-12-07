@extends('layouts.admin')
@section('page_title', 'Recruitment Pipeline')
@section('breadcrumbs', 'HR & Staff / Recruitment')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.hr.recruitment.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Candidate</h2>
        <input type="text" name="candidate_name" required placeholder="Candidate Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="role" required placeholder="Target Role (e.g. Makeup Artist, Sales)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" required placeholder="Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="stage" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Applied','Screening','Interview','Offered','Hired','Rejected'] as $stage)
                <option value="{{ $stage }}">{{ $stage }}</option>
            @endforeach
        </select>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Candidate</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Candidate</th><th class="px-4 py-3">Role</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Stage</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($notes as $c)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $c['candidate_name'] ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $c['role'] ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $c['phone'] ?? '-' }}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-xs font-medium">{{ $c['stage'] ?? 'Applied' }}</span></td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No candidates in pipeline yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
