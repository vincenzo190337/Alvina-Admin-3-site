@extends('layouts.admin')
@section('page_title', 'Staff Payroll')
@section('breadcrumbs', 'HR & Staff / Payroll')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.hr.payroll.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Generate Monthly Payslip</h2>
        <select name="staff_member_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($staff as $member)
                <option value="{{ $member->id }}">{{ $member->name }} (Basic: ৳{{ number_format((float) ($member->basic_salary ?? 0), 0) }})</option>
            @endforeach
        </select>
        <input type="text" name="period_month" value="{{ now()->format('Y-m') }}" required placeholder="YYYY-MM" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-2">
            <input type="number" step="0.01" name="allowances" value="0" placeholder="Allowances (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.01" name="deductions" value="0" placeholder="Deductions (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Generate Payroll</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Staff</th><th class="px-4 py-3">Month</th><th class="px-4 py-3">Net Salary</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($payrolls as $pay)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $pay->payroll_code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $pay->staff?->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $pay->period_month }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $pay->net_salary, 0) }}</td>
                        <td class="px-4 py-3">{{ $pay->status }}</td>
                        <td class="px-4 py-3 text-right">
                            @if($pay->status !== 'Paid')
                                <form method="POST" action="{{ route('admin.hr.payroll.pay', $pay) }}">
                                    @csrf
                                    <button type="submit" class="btn-alvina px-3 py-1 rounded text-xs font-semibold">Mark Paid</button>
                                </form>
                            @else
                                <span class="text-xs text-emerald-600 font-semibold">Paid</span>
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No payroll slips generated yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $payrolls->links() }}</div>
    </div>
</div>
@endsection
