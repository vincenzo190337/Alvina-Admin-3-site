<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $order->order_number }}</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-white text-slate-900 p-8 max-w-3xl mx-auto">
    <div class="no-print flex justify-end mb-4">
        <button type="button" onclick="window.print()" class="btn-alvina px-4 py-1.5 rounded-lg text-xs font-semibold">Print Invoice</button>
    </div>
    <div class="flex justify-between items-start border-b border-slate-200 pb-6">
        <div>
            <h1 class="text-2xl font-bold tracking-wider">ALVINA</h1>
            <p class="text-xs text-slate-600">Mohammadpur, Adabor, Dhaka-1207 &middot; 01956591199</p>
        </div>
        <div class="text-right text-sm">
            <p class="font-bold">Invoice #{{ $order->order_number }}</p>
            <p class="text-xs text-slate-500">{{ $order->created_at?->format('d M Y') }}</p>
        </div>
    </div>

    <div class="py-4 text-sm">
        <p class="font-semibold">{{ $order->customer_name }} ({{ $order->customer_phone }})</p>
        <p class="text-slate-600">{{ $order->shipping_address }}</p>
    </div>

    <table class="w-full text-sm border-y border-slate-200 my-4">
        <thead class="text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr><th class="py-2 text-left">Item</th><th class="py-2">Qty</th><th class="py-2 text-right">Amount</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @foreach($order->items as $item)
                <tr>
                    <td class="py-2">{{ $item->product_name }}</td>
                    <td class="py-2 text-center">{{ $item->quantity }}</td>
                    <td class="py-2 text-right">৳{{ number_format((float)$item->line_total, 0) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <div class="text-right text-sm space-y-1">
        <p>Subtotal: ৳{{ number_format((float)$order->subtotal, 0) }}</p>
        <p>Delivery ({{ $order->delivery_zone }}): ৳{{ number_format((float)$order->delivery_fee, 0) }}</p>
        <p>Discount: ৳{{ number_format((float)$order->discount, 0) }}</p>
        <p class="text-lg font-bold">Total: ৳{{ number_format((float)$order->total_amount, 0) }}</p>
    </div>
</body>
</html>
