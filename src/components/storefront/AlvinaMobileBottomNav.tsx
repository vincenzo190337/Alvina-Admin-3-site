import React, { useEffect, useState } from 'react';
import { Home, LayoutGrid, ShoppingBag, Tag, User } from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';

interface AlvinaMobileBottomNavProps {
  activeSection: 'home' | 'categories' | 'offers' | 'cart' | 'account';
  onHome: () => void;
  onCategories: () => void;
  onOffers: () => void;
  onCart: () => void;
  onAccount: () => void;
}

export const AlvinaMobileBottomNav: React.FC<AlvinaMobileBottomNavProps> = ({
  activeSection,
  onHome,
  onCategories,
  onOffers,
  onCart,
  onAccount,
}) => {
  const { language, cartCount, isCartOpen, prefersReducedMotion, batterySaver } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const [cartPop, setCartPop] = useState(false);
  const [cartShake, setCartShake] = useState(false);

  useEffect(() => {
    let timer: number | null = null;
    const onPop = () => {
      setCartPop(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setCartPop(false), 420);
    };
    window.addEventListener('alvina-cart-pop', onPop);
    return () => {
      window.removeEventListener('alvina-cart-pop', onPop);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const canShake = cartCount > 0 && !isCartOpen && !prefersReducedMotion && !batterySaver;
    if (!canShake) {
      setCartShake(false);
      return;
    }
    let burstTimer: number | null = null;
    const triggerBurst = () => {
      setCartShake(true);
      if (burstTimer) window.clearTimeout(burstTimer);
      burstTimer = window.setTimeout(() => setCartShake(false), 520);
    };
    const intervalId = window.setInterval(triggerBurst, 2000);
    return () => {
      window.clearInterval(intervalId);
      if (burstTimer) window.clearTimeout(burstTimer);
      setCartShake(false);
    };
  }, [cartCount, isCartOpen, prefersReducedMotion, batterySaver]);

  const items = [
    { id: 'home' as const, label: isBn ? 'হোম' : 'Home', icon: Home, onClick: onHome },
    { id: 'categories' as const, label: isBn ? 'ক্যাটাগরি' : 'Shop', icon: LayoutGrid, onClick: onCategories },
    { id: 'offers' as const, label: isBn ? 'অফার' : 'Offers', icon: Tag, onClick: onOffers },
    { id: 'cart' as const, label: isBn ? 'ব্যাগ' : 'Bag', icon: ShoppingBag, onClick: onCart, badge: cartCount },
    { id: 'account' as const, label: isBn ? 'অ্যাকাউন্ট' : 'Account', icon: User, onClick: onAccount },
  ];

  return (
    <nav
      aria-label={isBn ? 'মোবাইল ন্যাভিগেশন' : 'Mobile Navigation'}
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F4]/95 dark:bg-[#141413]/95 backdrop-blur-md border-t border-[#E6E1D8] dark:border-[#2C2926] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const isBag = item.id === 'cart';
          return (
            <button
              key={item.id}
              type="button"
              data-alvina-cart-target={isBag ? 'mobile' : undefined}
              onClick={item.onClick}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-all ${
                active ? 'text-[#C86D7E] dark:text-[#D8A0A8]' : 'text-[#171717]/70 dark:text-[#F5F2EA]/70'
              } ${isBag && cartPop ? 'scale-110' : 'scale-100'}`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isBag && cartShake ? 'alvina-cart-shake' : ''}`} />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#C86D7E] dark:bg-[#B87681] text-white text-[9px] font-bold flex items-center justify-center tabular-nums transition-transform ${
                      isBag && cartPop ? 'scale-125' : 'scale-100'
                    }`}
                  >
                    {item.badge >= 10 ? '10+' : item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
