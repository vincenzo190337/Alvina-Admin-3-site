<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', config('app.name', 'ALVINA'))</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        .btn-alvina {
            background-color: #A085AB;
            color: #FFFFFF;
            transition: background-color 150ms ease;
        }
        .btn-alvina:hover {
            background-color: #C192D6;
        }
    </style>
    @livewireStyles
</head>
<body class="bg-white text-slate-900 antialiased min-h-screen">
    @yield('content')
    @livewireScripts
</body>
</html>
