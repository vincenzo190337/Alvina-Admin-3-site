<?php

namespace App\Livewire;

use App\Models\Order;
use App\Services\OrderWorkflowService;
use Livewire\Component;
use Livewire\WithPagination;

class OrderStatusBoard extends Component
{
    use WithPagination;

    public string $search = '';
    public string $division = 'All';
    public string $status = 'All';
    public string $source = 'All';

    public function updatingSearch(): void
    {
        $this->resetPage();
    }

    public function updatingDivision(): void
    {
        $this->resetPage();
    }

    public function updatingStatus(): void
    {
        $this->resetPage();
    }

    public function setStatus(int $orderId, string $newStatus, OrderWorkflowService $workflow): void
    {
        $order = Order::find($orderId);
        if ($order) {
            $workflow->transitionStatus($order, $newStatus, auth()->user()?->name ?? 'Admin');
        }
    }

    public function render()
    {
        $query = Order::with(['items', 'shipments'])->latest();

        if ($this->division !== 'All') {
            $query->where('division', $this->division);
        }
        if ($this->status !== 'All') {
            $query->where('status', $this->status);
        }
        if ($this->source !== 'All') {
            $query->where('source', $this->source);
        }
        if (trim($this->search) !== '') {
            $s = trim($this->search);
            $query->where(fn ($q) => $q
                ->where('order_number', 'like', "%{$s}%")
                ->orWhere('customer_name', 'like', "%{$s}%")
                ->orWhere('customer_phone', 'like', "%{$s}%"));
        }

        return view('livewire.order-status-board', [
            'orders' => $query->paginate(20),
            'statuses' => OrderWorkflowService::STATUSES,
        ]);
    }
}
