import React, { useMemo, useState } from 'react';
import { Award, Crown, Gift, Plus, Save, Sparkles, Trash2, Users } from 'lucide-react';
import {
  Language,
  LoyaltyRuleConfig,
  MembershipTier,
  Order,
  RegisteredWebCustomer,
} from '../../types';
import { INITIAL_LOYALTY_RULES, INITIAL_MEMBERSHIP_TIERS } from '../../data/initialData';

interface WebsiteMembershipLoyaltyViewProps {
  membershipTiers?: MembershipTier[];
  onSaveMembershipTiers?: (next: MembershipTier[]) => void;
  loyaltyRules?: LoyaltyRuleConfig;
  onSaveLoyaltyRules?: (next: LoyaltyRuleConfig) => void;
  registeredCustomers?: RegisteredWebCustomer[];
  onSaveRegisteredCustomers?: (next: RegisteredWebCustomer[]) => void;
  orders?: Order[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const WebsiteMembershipLoyaltyView: React.FC<WebsiteMembershipLoyaltyViewProps> = ({
  membershipTiers = INITIAL_MEMBERSHIP_TIERS,
  onSaveMembershipTiers,
  loyaltyRules = INITIAL_LOYALTY_RULES,
  onSaveLoyaltyRules,
  registeredCustomers = [],
  onSaveRegisteredCustomers,
  orders = [],
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'tiers' | 'loyalty' | 'members'>('tiers');
  const [editingTierId, setEditingTierId] = useState<string | null>(null);
  const [tierForm, setTierForm] = useState<Omit<MembershipTier, 'id'>>({
    name: '',
    badgeColor: '#F472B6',
    minSpend: 5000,
    minOrders: 2,
    skincareDiscountPercent: 5,
    dressDiscountPercent: 5,
    freeDeliveryEnabled: false,
    freeDeliveryThreshold: 2500,
    earlyAccessHours: 12,
    birthdayDiscountPercent: 10,
    anniversaryDiscountPercent: 10,
    pointsMultiplier: 1.5,
    expiryDays: 365,
    benefits: ['Exclusive member pricing', 'Birthday & Anniversary surprises'],
    memberOnlyOffersEnabled: true,
    status: 'Active',
  });
  const [benefitsInput, setBenefitsInput] = useState(
    'Exclusive member pricing\nBirthday & Anniversary surprises'
  );
  const [rulesDraft, setRulesDraft] = useState<LoyaltyRuleConfig>(loyaltyRules);

  const spendByPhone = useMemo(() => {
    const map = new Map<string, { spend: number; count: number }>();
    orders
      .filter((o) => !o.deletedAt && !['Cancelled', 'Cancelled Delivery', 'Returned'].includes(o.status))
      .forEach((o) => {
        const phone = (o.phone || '').replace(/[^0-9+]/g, '');
        if (!phone) return;
        const prev = map.get(phone) || { spend: 0, count: 0 };
        map.set(phone, { spend: prev.spend + Number(o.total || 0), count: prev.count + 1 });
      });
    return map;
  }, [orders]);

  const handleSaveTier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tierForm.name.trim()) return;
    const benefits = benefitsInput
      .split('\n')
      .map((b) => b.trim())
      .filter(Boolean);

    if (editingTierId) {
      onSaveMembershipTiers?.(
        membershipTiers.map((t) =>
          t.id === editingTierId ? { ...tierForm, benefits, id: editingTierId } : t
        )
      );
      setEditingTierId(null);
      onNotify?.('success', 'Membership tier updated.');
    } else {
      onSaveMembershipTiers?.([
        ...membershipTiers,
        { ...tierForm, benefits, id: `tier-${Date.now()}` },
      ]);
      onNotify?.('success', 'Membership tier created.');
    }
    setTierForm({
      name: '',
      badgeColor: '#F472B6',
      minSpend: 5000,
      minOrders: 2,
      skincareDiscountPercent: 5,
      dressDiscountPercent: 5,
      freeDeliveryEnabled: false,
      freeDeliveryThreshold: 2500,
      earlyAccessHours: 12,
      birthdayDiscountPercent: 10,
      anniversaryDiscountPercent: 10,
      pointsMultiplier: 1.5,
      expiryDays: 365,
      benefits: [],
      memberOnlyOffersEnabled: true,
      status: 'Active',
    });
    setBenefitsInput('');
  };

  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveLoyaltyRules?.(rulesDraft);
    onNotify?.('success', 'Loyalty points earning & redemption rules saved.');
  };

  const adjustMember = (custId: string, patch: Partial<RegisteredWebCustomer>) => {
    onSaveRegisteredCustomers?.(
      registeredCustomers.map((c) => (c.id === custId ? { ...c, ...patch } : c))
    );
    onNotify?.('success', 'Member account tier/points updated.');
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span>
              {isBn
                ? 'মেম্বারশিপ ও লয়্যালটি'
                : 'Membership & Loyalty'}
            </span>
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('tiers')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'tiers'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Membership Levels ({membershipTiers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('loyalty')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'loyalty'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Points Earning & Redemption
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'members'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Member Accounts ({registeredCustomers.length})
          </button>
        </div>
      </div>

      {/* TAB 1: MEMBERSHIP TIERS */}
      {activeTab === 'tiers' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveTier}
            className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {editingTierId ? 'Edit Membership Tier' : 'Add Membership Tier'}
              </h3>
              {editingTierId && (
                <button
                  type="button"
                  onClick={() => setEditingTierId(null)}
                  className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                required
                value={tierForm.name}
                onChange={(e) => setTierForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Tier Name (e.g. Gold)"
                className="col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
              <input
                type="color"
                value={tierForm.badgeColor}
                onChange={(e) => setTierForm((p) => ({ ...p, badgeColor: e.target.value }))}
                title="Tier Badge Color"
                className="w-full h-9 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Spend ৳</label>
                <input
                  type="number"
                  min={0}
                  value={tierForm.minSpend}
                  onChange={(e) => setTierForm((p) => ({ ...p, minSpend: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Orders</label>
                <input
                  type="number"
                  min={0}
                  value={tierForm.minOrders}
                  onChange={(e) => setTierForm((p) => ({ ...p, minOrders: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Expiry (Days)</label>
                <input
                  type="number"
                  min={30}
                  value={tierForm.expiryDays}
                  onChange={(e) => setTierForm((p) => ({ ...p, expiryDays: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Dress Disc %</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={tierForm.dressDiscountPercent}
                  onChange={(e) => setTierForm((p) => ({ ...p, dressDiscountPercent: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Skincare Disc %</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={tierForm.skincareDiscountPercent}
                  onChange={(e) => setTierForm((p) => ({ ...p, skincareDiscountPercent: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Points Multiplier</label>
                <input
                  type="number"
                  step={0.1}
                  min={1}
                  value={tierForm.pointsMultiplier}
                  onChange={(e) => setTierForm((p) => ({ ...p, pointsMultiplier: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Birthday Disc %</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={tierForm.birthdayDiscountPercent}
                  onChange={(e) => setTierForm((p) => ({ ...p, birthdayDiscountPercent: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Anniversary Disc %</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={tierForm.anniversaryDiscountPercent}
                  onChange={(e) =>
                    setTierForm((p) => ({ ...p, anniversaryDiscountPercent: Number(e.target.value) }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Early Access (Hrs)</label>
                <input
                  type="number"
                  min={0}
                  value={tierForm.earlyAccessHours}
                  onChange={(e) => setTierForm((p) => ({ ...p, earlyAccessHours: Number(e.target.value) }))}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="text-[var(--admin-text)] font-semibold">Free Delivery</span>
                <input
                  type="checkbox"
                  checked={tierForm.freeDeliveryEnabled}
                  onChange={(e) => setTierForm((p) => ({ ...p, freeDeliveryEnabled: e.target.checked }))}
                  className="accent-[#0F2342]"
                />
              </label>
              <label className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="text-[var(--admin-text)] font-semibold">Member-Only Offers</span>
                <input
                  type="checkbox"
                  checked={tierForm.memberOnlyOffersEnabled}
                  onChange={(e) => setTierForm((p) => ({ ...p, memberOnlyOffersEnabled: e.target.checked }))}
                  className="accent-[#0F2342]"
                />
              </label>
            </div>

            {tierForm.freeDeliveryEnabled && (
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                  Free Delivery Min Spend ৳ (0 = Always Free)
                </label>
                <input
                  type="number"
                  min={0}
                  value={tierForm.freeDeliveryThreshold}
                  onChange={(e) => setTierForm((p) => ({ ...p, freeDeliveryThreshold: Number(e.target.value) }))}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Tier Benefits (one per line)
              </label>
              <textarea
                rows={3}
                value={benefitsInput}
                onChange={(e) => setBenefitsInput(e.target.value)}
                placeholder="One perk per line..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingTierId ? 'Update Membership Tier' : 'Create Membership Tier'}</span>
            </button>
          </form>

          <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
            {membershipTiers.map((tier) => (
              <div
                key={tier.id}
                className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: tier.badgeColor || '#F472B6' }}
                    />
                    <h4 className="font-bold text-sm text-[var(--admin-text)]">{tier.name}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      tier.status === 'Active'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-500/20 text-slate-300'
                    }`}
                  >
                    {tier.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-[var(--admin-soft-text)]">
                  <div>Min Spend: ৳{tier.minSpend.toLocaleString()}</div>
                  <div>Min Orders: {tier.minOrders}</div>
                  <div>Dress: {tier.dressDiscountPercent}% OFF</div>
                  <div>Skincare: {tier.skincareDiscountPercent}% OFF</div>
                  <div>Birthday: {tier.birthdayDiscountPercent}% OFF</div>
                  <div>Anniversary: {tier.anniversaryDiscountPercent}% OFF</div>
                  <div>Points: {tier.pointsMultiplier}×</div>
                  <div>Early Access: {tier.earlyAccessHours}h</div>
                </div>

                <ul className="space-y-1 text-[11px] text-[var(--admin-text-muted)]">
                  {tier.benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#60A5FA] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--admin-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTierId(tier.id);
                      const { id: _id, ...rest } = tier;
                      setTierForm(rest);
                      setBenefitsInput((tier.benefits || []).join('\n'));
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer"
                  >
                    Edit Tier
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveMembershipTiers?.(membershipTiers.filter((t) => t.id !== tier.id))
                    }
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="Delete Tier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: LOYALTY RULES */}
      {activeTab === 'loyalty' && (
        <form
          onSubmit={handleSaveRules}
          className="max-w-2xl p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#60A5FA]" />
              <span>Loyalty Points Earning & Checkout Redemption Rules</span>
            </h3>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="font-bold text-[var(--admin-text)]">Enable Loyalty</span>
              <input
                type="checkbox"
                checked={rulesDraft.enabled}
                onChange={(e) => setRulesDraft((p) => ({ ...p, enabled: e.target.checked }))}
                className="accent-[#0F2342]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                Spend Amount per Earn Unit (৳)
              </label>
              <input
                type="number"
                min={1}
                value={rulesDraft.earnPerAmount}
                onChange={(e) => setRulesDraft((p) => ({ ...p, earnPerAmount: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                Base Points Earned per Unit
              </label>
              <input
                type="number"
                min={1}
                value={rulesDraft.pointsPerUnit}
                onChange={(e) => setRulesDraft((p) => ({ ...p, pointsPerUnit: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                Redeem Value per Point (৳)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.1}
                value={rulesDraft.redeemValuePerPoint}
                onChange={(e) =>
                  setRulesDraft((p) => ({ ...p, redeemValuePerPoint: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                Minimum Points to Redeem
              </label>
              <input
                type="number"
                min={0}
                value={rulesDraft.minPointsToRedeem}
                onChange={(e) =>
                  setRulesDraft((p) => ({ ...p, minPointsToRedeem: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                Max Redeem % of Order Subtotal
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={rulesDraft.maxRedeemPercentOfOrder}
                onChange={(e) =>
                  setRulesDraft((p) => ({ ...p, maxRedeemPercentOfOrder: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Points Expiry (Days)
              </label>
              <input
                type="number"
                min={30}
                value={rulesDraft.pointsExpiryDays}
                onChange={(e) =>
                  setRulesDraft((p) => ({ ...p, pointsExpiryDays: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Loyalty Configuration</span>
          </button>
        </form>
      )}

      {/* TAB 3: REGISTERED MEMBERS */}
      {activeTab === 'members' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#60A5FA]" />
              <span>Website Member Tiers & Reward Points</span>
            </h3>
            <span className="text-[11px] text-[var(--admin-text-muted)]">
              Changes sync immediately to storefront customer accounts
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Mobile</th>
                  <th className="p-3">Verified Spend</th>
                  <th className="p-3">Membership Tier</th>
                  <th className="p-3">Reward Points</th>
                  <th className="p-3">Occasions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {registeredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                      No registered storefront accounts yet.
                    </td>
                  </tr>
                ) : (
                  registeredCustomers.map((c) => {
                    const stats = spendByPhone.get((c.phone || '').replace(/[^0-9+]/g, '')) || {
                      spend: 0,
                      count: 0,
                    };
                    return (
                      <tr key={c.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3 font-bold text-[var(--admin-text)]">{c.name}</td>
                        <td className="p-3 font-mono text-[#60A5FA]">{c.phone}</td>
                        <td className="p-3 font-mono">
                          ৳{stats.spend.toLocaleString()} ({stats.count} orders)
                        </td>
                        <td className="p-3">
                          <select
                            value={c.membershipTierId || membershipTiers[0]?.id || 'tier-regular'}
                            onChange={(e) =>
                              adjustMember(c.id, { membershipTierId: e.target.value })
                            }
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
                          >
                            {membershipTiers.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5 font-mono">
                            <Award className="w-3.5 h-3.5 text-amber-400" />
                            <input
                              type="number"
                              min={0}
                              value={c.rewardPoints || 0}
                              onChange={(e) =>
                                adjustMember(c.id, { rewardPoints: Math.max(0, Number(e.target.value)) })
                              }
                              className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                            />
                          </div>
                        </td>
                        <td className="p-3 text-[11px] text-[var(--admin-text-muted)]">
                          {c.birthday ? `🎂 ${c.birthday}` : ''}
                          {c.birthday && c.weddingAnniversary ? ' · ' : ''}
                          {c.weddingAnniversary ? `💍 ${c.weddingAnniversary}` : ''}
                          {!c.birthday && !c.weddingAnniversary ? '—' : ''}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
