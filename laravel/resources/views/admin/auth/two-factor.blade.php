@extends('layouts.app')

@section('title', 'Two-Factor Verification — ALVINA')

@section('content')
<div class="min-h-screen flex items-center justify-center p-6 bg-slate-50">
    <form method="POST" action="{{ route('admin.2fa.verify') }}" class="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
        @csrf
        <h1 class="text-lg font-bold text-slate-900">Two-Factor Verification</h1>
        <p class="text-xs text-slate-500">Enter your 6-digit authenticator code or a single-use recovery code to unlock this admin session.</p>
        @if($errors->any())
            <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{{ $errors->first() }}</div>
        @endif
        <input type="text" name="code" required autocomplete="one-time-code" placeholder="123456 or XXXX-XXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Verify</button>
    </form>
</div>
@endsection
