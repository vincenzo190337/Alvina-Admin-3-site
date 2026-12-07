@extends('layouts.app')

@section('title', 'Reset Password — ALVINA')

@section('content')
<div class="min-h-screen flex items-center justify-center p-6 bg-slate-50">
    <form method="POST" action="{{ route('admin.password.email') }}" class="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
        @csrf
        <h1 class="text-lg font-bold text-slate-900">Admin Password Reset</h1>
        @if(session('status'))
            <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{{ session('status') }}</div>
        @endif
        <input type="email" name="email" required placeholder="Administrator Email" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Request Reset</button>
        <div class="text-center text-xs"><a href="{{ route('admin.login') }}" class="text-[#A085AB] hover:underline">Back to Sign In</a></div>
    </form>
</div>
@endsection
