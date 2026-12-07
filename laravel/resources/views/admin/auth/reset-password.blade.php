@extends('layouts.app')

@section('title', 'Reset Password — ALVINA Admin')

@section('content')
<div class="min-h-screen flex items-center justify-center p-6 bg-slate-50">
    <div class="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
        <div class="text-center space-y-1">
            <div class="text-xl font-bold tracking-wider text-slate-900">ALVINA</div>
            <h1 class="text-base font-semibold text-slate-700">Set New Password</h1>
        </div>

        @if($errors->any())
            <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{{ $errors->first() }}</div>
        @endif

        <form method="POST" action="{{ route('admin.password.update') }}" class="space-y-4">
            @csrf
            <input type="hidden" name="token" value="{{ $token }}">
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input type="email" name="email" required value="{{ old('email', request('email')) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">New Password</label>
                <input type="password" name="password" required minlength="8" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Confirm Password</label>
                <input type="password" name="password_confirmation" required minlength="8" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
            </div>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Reset Password</button>
        </form>
        <div class="text-center">
            <a href="{{ route('admin.login') }}" class="text-xs text-[#A085AB] hover:underline">Back to Sign In</a>
        </div>
    </div>
</div>
@endsection
