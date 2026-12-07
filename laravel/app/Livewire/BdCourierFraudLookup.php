<?php

namespace App\Livewire;

use App\Services\CourierGatewayService;
use Livewire\Component;
use RuntimeException;

class BdCourierFraudLookup extends Component
{
    public string $phone = '';
    public ?array $result = null;
    public string $error = '';

    public function check(CourierGatewayService $gateway): void
    {
        $this->error = '';
        $this->result = null;

        if (trim($this->phone) === '') {
            $this->error = 'Enter a customer phone number.';
            return;
        }

        try {
            $record = $gateway->checkCustomerFraud($this->phone);
            $this->result = $record->toArray();
        } catch (RuntimeException $e) {
            $this->error = $e->getMessage();
        }
    }

    public function render()
    {
        return view('livewire.bd-courier-fraud-lookup');
    }
}
