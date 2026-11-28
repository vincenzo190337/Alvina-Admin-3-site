import React from 'react';
import { Truck, UserCheck, Landmark, Banknote, Smartphone, Package } from 'lucide-react';

interface BadgeStyle {
  short: string;
  bg: string;
  fg: string;
  ring: string;
}

const COURIER_BRANDS: { match: string; style: BadgeStyle }[] = [
  { match: 'steadfast', style: { short: 'SF', bg: 'bg-[#00A884]/15', fg: 'text-[#00A884]', ring: 'border-[#00A884]/35' } },
  { match: 'pathao', style: { short: 'PT', bg: 'bg-[#E53E3E]/15', fg: 'text-[#E53E3E]', ring: 'border-[#E53E3E]/35' } },
  { match: 'redx', style: { short: 'RX', bg: 'bg-[#DC2626]/15', fg: 'text-[#DC2626]', ring: 'border-[#DC2626]/35' } },
  { match: 'paperfly', style: { short: 'PF', bg: 'bg-[#2563EB]/15', fg: 'text-[#3B82F6]', ring: 'border-[#2563EB]/35' } },
  { match: 'ecourier', style: { short: 'eC', bg: 'bg-[#16A34A]/15', fg: 'text-[#16A34A]', ring: 'border-[#16A34A]/35' } },
  { match: 'sundarban', style: { short: 'SB', bg: 'bg-[#D97706]/15', fg: 'text-[#D97706]', ring: 'border-[#D97706]/35' } },
  { match: 'carrybee', style: { short: 'CB', bg: 'bg-[#CA8A04]/15', fg: 'text-[#EAB308]', ring: 'border-[#CA8A04]/35' } },
  { match: 'personal', style: { short: 'PD', bg: 'bg-[#0F2342]/15', fg: 'text-[#0F2342]', ring: 'border-[#0F2342]/35' } },
];

const PAYMENT_BRANDS: { match: string; style: BadgeStyle }[] = [
  { match: 'bkash', style: { short: 'bK', bg: 'bg-[#E2136E]/15', fg: 'text-[#E2136E]', ring: 'border-[#E2136E]/35' } },
  { match: 'nagad', style: { short: 'NG', bg: 'bg-[#F26522]/15', fg: 'text-[#F26522]', ring: 'border-[#F26522]/35' } },
  { match: 'rocket', style: { short: 'RK', bg: 'bg-[#F472B6]/15', fg: 'text-[#EC4899]', ring: 'border-[#F472B6]/35' } },
  { match: 'upay', style: { short: 'UP', bg: 'bg-[#0EA5E9]/15', fg: 'text-[#0EA5E9]', ring: 'border-[#0EA5E9]/35' } },
  { match: 'bank', style: { short: 'BK', bg: 'bg-[#1E3A8A]/15', fg: 'text-[#1E3A8A]', ring: 'border-[#1E3A8A]/35' } },
  { match: 'cash', style: { short: '৳', bg: 'bg-emerald-500/15', fg: 'text-emerald-500', ring: 'border-emerald-500/35' } },
];

export const CourierBrandIcon: React.FC<{ name?: string; size?: 'sm' | 'md' }> = ({
  name = '',
  size = 'md',
}) => {
  const lower = name.toLowerCase();
  const hit = COURIER_BRANDS.find((b) => lower.includes(b.match));
  const dims = size === 'sm' ? 'w-7 h-7 text-[10px] rounded-lg' : 'w-9 h-9 text-xs rounded-xl';

  if (lower.includes('personal')) {
    return (
      <span className={`${dims} inline-flex items-center justify-center font-black border bg-[#0F2342]/15 text-[#0F2342] border-[#0F2342]/35 shrink-0`}>
        <UserCheck className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </span>
    );
  }
  if (hit) {
    return (
      <span className={`${dims} inline-flex items-center justify-center font-black tracking-tight border ${hit.style.bg} ${hit.style.fg} ${hit.style.ring} shrink-0`}>
        {hit.style.short}
      </span>
    );
  }
  return (
    <span className={`${dims} inline-flex items-center justify-center border bg-[var(--admin-surface)] text-[#0F2342] border-[var(--admin-border)] shrink-0`}>
      {lower.includes('manual') || lower.includes('unassigned') ? (
        <Package className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      ) : (
        <Truck className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      )}
    </span>
  );
};

export const PaymentBrandIcon: React.FC<{ provider?: string; kind?: 'Bank' | 'MFS' | string; size?: 'sm' | 'md' }> = ({
  provider = '',
  kind = '',
  size = 'md',
}) => {
  const lower = `${provider} ${kind}`.toLowerCase();
  const hit = PAYMENT_BRANDS.find((b) => lower.includes(b.match));
  const dims = size === 'sm' ? 'w-7 h-7 text-[10px] rounded-lg' : 'w-9 h-9 text-xs rounded-xl';

  if (hit) {
    return (
      <span className={`${dims} inline-flex items-center justify-center font-black tracking-tight border ${hit.style.bg} ${hit.style.fg} ${hit.style.ring} shrink-0`}>
        {hit.style.short}
      </span>
    );
  }
  if (lower.includes('bank')) {
    return (
      <span className={`${dims} inline-flex items-center justify-center border bg-[#1E3A8A]/15 text-[#1E3A8A] border-[#1E3A8A]/35 shrink-0`}>
        <Landmark className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </span>
    );
  }
  if (lower.includes('mfs')) {
    return (
      <span className={`${dims} inline-flex items-center justify-center border bg-sky-500/15 text-sky-400 border-sky-500/35 shrink-0`}>
        <Smartphone className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </span>
    );
  }
  return (
    <span className={`${dims} inline-flex items-center justify-center border bg-emerald-500/15 text-emerald-500 border-emerald-500/35 shrink-0`}>
      <Banknote className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
    </span>
  );
};
