@extends('layouts.app')

@section('title', $title ?? 'ALVINA — Scheduled Maintenance')

@section('content')
<div class="min-h-screen flex items-center justify-center p-6 bg-slate-50">
    <div class="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
        <div class="w-12 h-12 mx-auto rounded-xl bg-[#A085AB] text-white flex items-center justify-center text-lg font-extrabold tracking-widest">A</div>
        <h1 class="text-xl font-bold text-slate-900">{{ $title ?? 'ALVINA — Scheduled Maintenance' }}</h1>
        <p class="text-sm text-slate-600">{{ $message ?? 'We are performing scheduled updates and will return shortly.' }}</p>
        <div class="pt-2 text-xs text-slate-400">Mohammadpur, Adabor, Dhaka-1207 &middot; 01956591199</div>
    </div>
</div>
@endsection
