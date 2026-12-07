@extends('layouts.app')

@section('title', 'Admin Sign In — ALVINA')

@section('content')
<div class="min-h-screen flex items-center justify-center p-6 bg-slate-50">
    <div class="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
        <div class="text-center space-y-1">
            <div class="text-xl font-bold tracking-wider text-slate-900">ALVINA</div>
            <h1 class="text-base font-semibold text-slate-700">Admin Sign In</h1>
        </div>

        @if($errors->any())
            <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{{ $errors->first() }}</div>
        @endif

        <form method="POST" action="{{ route('admin.login.submit') }}" class="space-y-4">
            @csrf
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input type="email" name="email" required value="{{ old('email') }}" autocomplete="email" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
            </div>
            <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <input type="password" name="password" required autocomplete="current-password" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
            </div>
            <div class="flex items-center justify-between text-xs">
                <label class="inline-flex items-center gap-1.5 text-slate-600">
                    <input type="checkbox" name="remember" value="1"> Keep signed in
                </label>
                <a href="{{ route('admin.password.request') }}" class="text-[#A085AB] hover:underline">Forgot Password?</a>
            </div>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Sign In</button>
        </form>
    </div>
</div>
@endsection
