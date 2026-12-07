@extends('layouts.storefront')

@section('title', 'Reset Password — ALVINA')

@section('content')
<div class="max-w-md mx-auto px-4 py-12">
    <div class="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Reset Customer Password</h1>
            <p class="text-xs text-slate-500 mt-1">Verify your 11-digit Bangladesh phone number via OTP to set a new password.</p>
        </div>

        <form method="POST" action="{{ route('customer.password.reset') }}" class="space-y-4">
            @csrf
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                <div class="flex gap-2">
                    <input id="reset_phone" type="text" name="phone" required value="{{ old('phone') }}" placeholder="01XXXXXXXXX"
                        class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
                    <button type="button" onclick="
                        fetch('{{ route('customer.otp.send') }}', {
                            method: 'POST',
                            headers: {'Content-Type':'application/json','X-CSRF-TOKEN':'{{ csrf_token() }}'},
                            body: JSON.stringify({phone: document.getElementById('reset_phone').value, purpose: 'reset'})
                        }).then(r => r.json()).then(d => {
                            document.getElementById('otp_hint').textContent = d.ok ? 'OTP sent to your phone.' : (d.error || 'Could not send OTP.');
                        });
                    " class="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:border-[#A085AB]">Send OTP</button>
                </div>
                <p id="otp_hint" class="text-[11px] text-[#A085AB] mt-1"></p>
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">6-Digit OTP</label>
                <input type="text" name="otp_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">New Password</label>
                <input type="password" name="password" required minlength="8" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
                <input type="password" name="password_confirmation" required minlength="8" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Reset Password</button>
        </form>
        <div class="text-center text-xs">
            <a href="{{ route('customer.login') }}" class="text-[#A085AB] hover:underline">Back to Sign In</a>
        </div>
    </div>
</div>
@endsection
