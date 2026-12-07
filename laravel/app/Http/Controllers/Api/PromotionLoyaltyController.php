<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AffiliatePartner;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\FlashSale;
use App\Models\GiftCard;
use App\Models\SystemSetting;
use App\Services\CustomerCrmSerializer;
use App\Services\PromotionLoyaltyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class PromotionLoyaltyController extends Controller
{
    public function __construct(
        private readonly PromotionLoyaltyService $promo
    ) {
    }

    public function saveCoupon(Request $request): JsonResponse
    {
        try {
            if (is_array($request->input('coupons'))) {
                $coupons = $this->promo->syncCoupons($request->input('coupons'));

                return response()->json(['ok' => true, 'coupons' => $coupons]);
            }

            $payload = is_array($request->input('coupon')) ? $request->input('coupon') : $request->all();
            $coupon = $this->promo->upsertCoupon($payload);

            return response()->json([
                'ok' => true,
                'coupon' => CustomerCrmSerializer::couponToFrontend($coupon),
                'coupons' => Coupon::orderByDesc('id')->get()->map(fn (Coupon $c) => CustomerCrmSerializer::couponToFrontend($c))->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function deleteCoupon(Request $request): JsonResponse
    {
        $id = $request->input('id');
        if ($id) {
            Coupon::where('id', (int) $id)->delete();
        } elseif ($code = $request->input('code')) {
            Coupon::where('code', strtoupper(trim((string) $code)))->delete();
        }

        return response()->json([
            'ok' => true,
            'coupons' => Coupon::orderByDesc('id')->get()->map(fn (Coupon $c) => CustomerCrmSerializer::couponToFrontend($c))->values(),
        ]);
    }

    public function saveFlashSale(Request $request): JsonResponse
    {
        if (is_array($request->input('flashSales'))) {
            return response()->json([
                'ok' => true,
                'flashSales' => $this->promo->syncFlashSales($request->input('flashSales')),
            ]);
        }

        $payload = is_array($request->input('flashSale')) ? $request->input('flashSale') : $request->all();
        $fs = $this->promo->upsertFlashSale($payload);

        return response()->json([
            'ok' => true,
            'flashSale' => CustomerCrmSerializer::flashSaleToFrontend($fs),
            'flashSales' => FlashSale::orderByDesc('id')->get()->map(fn (FlashSale $f) => CustomerCrmSerializer::flashSaleToFrontend($f))->values(),
        ]);
    }

    public function deleteFlashSale(Request $request): JsonResponse
    {
        $id = (int) $request->input('id', 0);
        if ($id > 0) {
            FlashSale::where('id', $id)->delete();
        }

        return response()->json([
            'ok' => true,
            'flashSales' => FlashSale::orderByDesc('id')->get()->map(fn (FlashSale $f) => CustomerCrmSerializer::flashSaleToFrontend($f))->values(),
        ]);
    }

    public function saveGiftCard(Request $request): JsonResponse
    {
        if (is_array($request->input('giftCards'))) {
            return response()->json([
                'ok' => true,
                'giftCards' => $this->promo->syncGiftCards($request->input('giftCards')),
            ]);
        }

        $payload = is_array($request->input('giftCard')) ? $request->input('giftCard') : $request->all();
        $gc = $this->promo->upsertGiftCard($payload);

        return response()->json([
            'ok' => true,
            'giftCard' => CustomerCrmSerializer::giftCardToFrontend($gc),
            'giftCards' => GiftCard::orderByDesc('id')->get()->map(fn (GiftCard $g) => CustomerCrmSerializer::giftCardToFrontend($g))->values(),
        ]);
    }

    public function redeemGiftCard(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:60'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'orderRef' => ['nullable', 'string', 'max:80'],
        ]);

        try {
            $card = $this->promo->redeemGiftCard(
                $data['code'],
                (float) $data['amount'],
                $data['orderRef'] ?? null,
                $request->user()?->name ?? 'Admin'
            );

            return response()->json([
                'ok' => true,
                'giftCard' => CustomerCrmSerializer::giftCardToFrontend($card),
                'giftCards' => GiftCard::orderByDesc('id')->get()->map(fn (GiftCard $g) => CustomerCrmSerializer::giftCardToFrontend($g))->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveLoyalty(Request $request): JsonResponse
    {
        $actor = $request->user()?->name ?? 'Admin';
        try {
            if (is_array($request->input('loyalty'))) {
                return response()->json([
                    'ok' => true,
                    'loyalty' => $this->promo->syncLoyaltyAccounts($request->input('loyalty'), $actor),
                ]);
            }

            $payload = is_array($request->input('account')) ? $request->input('account') : $request->all();
            $account = $this->promo->adjustLoyalty($payload, $actor);
            $tiers = SystemSetting::where('key', 'membership_tiers')->value('value') ?: CustomerCrmSerializer::defaultMembershipTiers();

            return response()->json([
                'ok' => true,
                'account' => $account,
                'loyalty' => Customer::orderByDesc('id')->get()
                    ->filter(fn (Customer $c) => (int) $c->loyalty_points > 0 || (int) $c->lifetime_points_earned > 0 || $c->loyalty_last_used_at !== null)
                    ->map(fn (Customer $c) => CustomerCrmSerializer::loyaltyAccountToFrontend($c, $tiers))
                    ->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveLoyaltyRules(Request $request): JsonResponse
    {
        $rules = is_array($request->input('loyaltyRules')) ? $request->input('loyaltyRules') : $request->all();
        SystemSetting::updateOrCreate(
            ['key' => 'loyalty_rule_config'],
            ['section' => 'loyalty', 'value' => $rules, 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'loyaltyRules' => $rules]);
    }

    public function saveMembershipTiers(Request $request): JsonResponse
    {
        $tiers = $request->input('membershipTiers');
        if (! is_array($tiers)) {
            return response()->json(['ok' => false, 'error' => 'membershipTiers array is required.'], 422);
        }

        SystemSetting::updateOrCreate(
            ['key' => 'membership_tiers'],
            ['section' => 'loyalty', 'value' => array_values($tiers), 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'membershipTiers' => array_values($tiers)]);
    }

    public function saveAffiliate(Request $request): JsonResponse
    {
        try {
            if (is_array($request->input('affiliates'))) {
                return response()->json([
                    'ok' => true,
                    'affiliates' => $this->promo->syncAffiliates($request->input('affiliates')),
                ]);
            }

            $payload = is_array($request->input('affiliate')) ? $request->input('affiliate') : $request->all();
            $aff = $this->promo->upsertAffiliate($payload);

            return response()->json([
                'ok' => true,
                'affiliate' => CustomerCrmSerializer::affiliateToFrontend($aff),
                'affiliates' => AffiliatePartner::orderByDesc('id')->get()->map(fn (AffiliatePartner $a) => CustomerCrmSerializer::affiliateToFrontend($a))->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveAffiliateConfig(Request $request): JsonResponse
    {
        $config = is_array($request->input('affiliateConfig')) ? $request->input('affiliateConfig') : $request->all();
        SystemSetting::updateOrCreate(
            ['key' => 'affiliate_config'],
            ['section' => 'affiliate', 'value' => $config, 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'affiliateConfig' => $config]);
    }

    public function processAffiliatePayout(Request $request): JsonResponse
    {
        try {
            $res = $this->promo->processAffiliatePayout($request->all(), $request->user()?->name ?? 'Admin');

            return response()->json($res);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function saveReferrers(Request $request): JsonResponse
    {
        $items = $request->input('referrers');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'referrers array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'referrers' => $this->promo->syncReferrers($items),
        ]);
    }

    public function saveReferralConfig(Request $request): JsonResponse
    {
        $config = is_array($request->input('referralConfig')) ? $request->input('referralConfig') : $request->all();
        SystemSetting::updateOrCreate(
            ['key' => 'referral_campaign_config'],
            ['section' => 'referral', 'value' => $config, 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'referralConfig' => $config]);
    }

    public function saveReferralRewards(Request $request): JsonResponse
    {
        $items = $request->input('referralRewards');
        if (! is_array($items)) {
            return response()->json(['ok' => false, 'error' => 'referralRewards array is required.'], 422);
        }

        return response()->json([
            'ok' => true,
            'referralRewards' => $this->promo->syncReferralRewards($items),
        ]);
    }

    public function actionReferralReward(Request $request, string $rewardId): JsonResponse
    {
        $data = $request->validate([
            'action' => ['required', 'in:approve,reward,reject'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $record = $this->promo->updateReferralRewardStatus($rewardId, $data['action'], $data['reason'] ?? null);

            return response()->json([
                'ok' => true,
                'reward' => CustomerCrmSerializer::referralRewardToFrontend($record),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }
}
