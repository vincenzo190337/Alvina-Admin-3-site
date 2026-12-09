<?php

namespace Tests\Unit;

use App\Services\BeautyParlourSerializer;
use App\Services\BeautyParlourService;
use RuntimeException;
use Tests\TestCase;

class BeautyParlourRulesTest extends TestCase
{
    public function test_home_service_location_is_strictly_rejected(): void
    {
        $service = app(BeautyParlourService::class);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('Only In-Parlour appointments are supported');

        $service->createBooking([
            'serviceLocation' => 'home_service',
            'branchId' => 'br-banani',
            'date' => '2026-12-20',
            'startTime' => '11:00',
            'customerName' => 'Test Client',
            'customerPhone' => '01711000001',
            'serviceIds' => ['bsrv-1'],
        ]);
    }

    public function test_time_conversion_helpers_are_consistent(): void
    {
        $minutes = BeautyParlourSerializer::timeToMinutes('14:30');
        $this->assertSame(870, $minutes);
        $this->assertSame('14:30', BeautyParlourSerializer::minutesToTime($minutes));
    }

    public function test_default_opening_hours_cover_all_weekdays(): void
    {
        $hours = BeautyParlourSerializer::defaultOpeningHours();
        $this->assertCount(7, $hours);
        $this->assertArrayHasKey('open', $hours[0]);
        $this->assertArrayHasKey('close', $hours[0]);
    }
}
