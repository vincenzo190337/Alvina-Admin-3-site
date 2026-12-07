@extends('layouts.storefront')

@section('title', 'Sign In — ALVINA')

@section('content')
<div class="max-w-md mx-auto px-4 py-14">
    <form method="POST" action="{{ route('customer.login.submit') }}" class="border border-slate-200 rounded-2xl p-7 bg-white space-y-4">
        @csrf
        <h1 class="text-xl font-bold text-slate-900">Customer Sign In</h1>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input type="text" name="phone" required value="{{ old('phone') }}" placeholder="01XXXXXXXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <input type="password" name="password" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Sign In</button>
        <p class="text-xs text-center text-slate-600">
            New to ALVINA? <a href="{{ route('customer.register') }}" class="text-[#A085AB] font-medium hover:underline">Create Account</a>
        </p>
    </form>
</div>
@endsection
