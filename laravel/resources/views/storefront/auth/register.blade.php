@extends('layouts.storefront')

@section('title', 'Register — ALVINA')

@section('content')
<div class="max-w-md mx-auto px-4 py-14">
    <form method="POST" action="{{ route('customer.register.submit') }}" class="border border-slate-200 rounded-2xl p-7 bg-white space-y-4">
        @csrf
        <h1 class="text-xl font-bold text-slate-900">Create Customer Account</h1>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input type="text" name="name" required value="{{ old('name') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <div class="flex gap-2">
                <input type="text" id="reg_phone" name="phone" required value="{{ old('phone') }}" placeholder="01XXXXXXXXX" class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <button type="button" id="send_otp_btn" onclick="sendCustomerOtp()" class="btn-alvina px-3.5 py-2 rounded-lg text-xs font-medium shrink-0">Send OTP</button>
            </div>
            <p id="otp_status" class="text-xs text-slate-500 mt-1"></p>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">6-Digit OTP Code</label>
            <input type="text" name="otp_code" required maxlength="6" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Password (min 8 chars)</label>
            <input type="password" name="password" required minlength="8" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Verify &amp; Register</button>
    </form>
</div>

<script>
    function sendCustomerOtp() {
        var phone = document.getElementById('reg_phone').value.trim();
        var btn = document.getElementById('send_otp_btn');
        var statusEl = document.getElementById('otp_status');
        if (!phone) { statusEl.textContent = 'Enter a phone number first.'; return; }

        fetch('{{ route('customer.otp.send') }}', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                'Accept': 'application/json'
            },
            body: JSON.stringify({ phone: phone, purpose: 'register' })
        }).then(r => r.json()).then(data => {
            if (!data.ok) {
                statusEl.textContent = data.error || 'Could not send OTP.';
                return;
            }
            statusEl.textContent = 'OTP sent. You may resend after 60 seconds.';
            var left = data.cooldown_seconds || 60;
            btn.disabled = true;
            var timer = setInterval(function () {
                left--;
                btn.textContent = left > 0 ? 'Resend (' + left + 's)' : 'Send OTP';
                if (left <= 0) {
                    clearInterval(timer);
                    btn.disabled = false;
                }
            }, 1000);
        });
    }
</script>
@endsection
