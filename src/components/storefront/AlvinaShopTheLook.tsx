import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Plus, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { formatTaka, getLocalizedLook, LookBundle, LookItem } from './alvinaWebsiteData';

function wrapOffset(diff: number, total: number): number {
  let res = diff;
  while (res > total / 2) res -= total;
  while (res < -total / 2) res += total;
  return res;
}

export const AlvinaShopTheLook: React.FC = () => {
  const { language, addMultipleToCart, prefersReducedMotion, catalog, lookbookSettings } = useAlvinaWebsite();
  const isBn = language === 'bn';

  const looks = useMemo<LookBundle[]>(
    () => lookbookSettings.looks.map((l) => getLocalizedLook(l, language)),
    [lookbookSettings.looks, language]
  );
  const totalLooks = looks.length;

  const [position, setPosition] = useState(0);
  const posRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [stageWidth, setStageWidth] = useState(960);
  useEffect(() => {
    const update = () => {
      if (stageRef.current) setStageWidth(stageRef.current.clientWidth);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const isMobile = stageWidth < 640;
  const cardWidth = isMobile ? Math.min(230, stageWidth * 0.6) : Math.min(310, stageWidth * 0.3);
  const cardHeight = Math.round(cardWidth * 1.32);
  const spacing = isMobile ? cardWidth * 0.68 : cardWidth * 0.85;

  const animateTo = useCallback(
    (target: number) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (prefersReducedMotion) {
        posRef.current = target;
        setPosition(target);
        return;
      }
      const start = posRef.current;
      const delta = target - start;
      const startTime = performance.now();
      const duration = 380;

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const next = start + delta * eased;
        posRef.current = next;
        setPosition(next);
        if (t < 1) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          posRef.current = target;
          setPosition(target);
        }
      };
      animFrameRef.current = requestAnimationFrame(step);
    },
    [prefersReducedMotion]
  );

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const dragStartRef = useRef<{ x: number; pos: number } | null>(null);
  const handlePointerDown = (e: React.PointerEvent) => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    dragStartRef.current = { x: e.clientX, pos: posRef.current };
  };
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const next = dragStartRef.current.pos - dx / spacing;
    posRef.current = next;
    setPosition(next);
  };
  const handlePointerUp = () => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    animateTo(Math.round(posRef.current));
  };

  const activeIdx = ((Math.round(position) % totalLooks) + totalLooks) % totalLooks;
  const activeLook = looks[activeIdx];

  const [sizeModalItems, setSizeModalItems] = useState<LookItem[] | null>(null);
  const [sizeSelection, setSizeSelection] = useState<Record<string, string>>({});
  const [isBundleSelection, setIsBundleSelection] = useState(false);

  const openSizePicker = (items: LookItem[], bundleMode: boolean) => {
    const needsSize = items.some((i) => i.sizes.length > 1);
    if (!needsSize) {
      addLookItemsDirect(items, {}, bundleMode);
      return;
    }
    const defaults: Record<string, string> = {};
    for (const it of items) {
      defaults[it.id] = it.sizes[0] || 'Free Size';
    }
    setSizeSelection(defaults);
    setIsBundleSelection(bundleMode);
    setSizeModalItems(items);
  };

  const addLookItemsDirect = (items: LookItem[], chosenSizes: Record<string, string>, bundleMode: boolean) => {
    const discountRate = bundleMode ? activeLook.bundleDiscountPercent / 100 : 0;
    const cartPayload = items.map((it) => {
      const catMatch = catalog.find((c) => c.id === it.productId);
      const unitPrice = bundleMode ? Math.round(it.price * (1 - discountRate)) : it.price;
      return {
        productId: it.productId,
        erpProductId: catMatch?.erpId,
        sku: catMatch?.sku,
        name: it.title,
        brand: it.brand,
        department: (it.kind === 'serum' || it.kind === 'sunscreen' || it.kind === 'lipcare' ? 'skincare' : 'dress') as
          | 'dress'
          | 'skincare',
        image: it.image,
        price: unitPrice,
        originalPrice: bundleMode ? it.price : it.originalPrice,
        size: chosenSizes[it.id] || it.sizes[0] || 'Free Size',
      };
    });
    addMultipleToCart(
      cartPayload,
      isBn
        ? bundleMode
          ? `“${activeLook.name}” বান্ডেল (${activeLook.bundleDiscountPercent}% ছাড়ে) ব্যাগে যোগ হয়েছে!`
          : `ব্যাগে যোগ করা হয়েছে!`
        : bundleMode
        ? `Added “${activeLook.name}” bundle (${activeLook.bundleDiscountPercent}% off) to bag!`
        : 'Added item to bag!'
    );
    setSizeModalItems(null);
  };

  const individualTotal = activeLook.items.reduce((s, i) => s + i.price, 0);
  const bundlePrice = Math.round(individualTotal * (1 - activeLook.bundleDiscountPercent / 100));
  const bundleSavings = individualTotal - bundlePrice;

  return (
    <section className="py-12 bg-[#F5F2EA] dark:bg-[#161514] border-y border-[#E6E1D8] dark:border-[#2C2926] overflow-hidden select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center mb-6">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#C86D7E] dark:text-[#D8A0A8]">
          <Sparkles className="w-3.5 h-3.5" />
          {isBn ? 'কিউরেটেড লুকবুক' : 'Curated Lookbook'}
        </span>
        <h2 className="font-display text-2xl sm:text-4xl font-bold mt-1">
          {isBn ? 'সম্পূর্ণ লুক ও বান্ডেল শপ করুন' : 'Shop the Complete Look'}
        </h2>
        <p className="text-xs sm:text-sm opacity-75 mt-1">
          {isBn
            ? 'ড্র্যাগ বা স্লাইড করে প্রতিটি লুকের ম্যাচিং ড্রেস ও স্কিনকেয়ার বান্ডেল দেখুন (১২% পর্যন্ত সাশ্রয়)'
            : 'Drag or slide to explore curated Dress & Skincare pairings — save up to 12% on bundles'}
        </p>
      </div>

      {/* 3D Perspective Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative mx-auto max-w-6xl touch-pan-y cursor-grab active:cursor-grabbing"
        style={{ height: `${cardHeight + 24}px` }}
      >
        <button
          type="button"
          onClick={() => animateTo(Math.round(posRef.current) - 1)}
          aria-label={isBn ? 'আগের লুক' : 'Previous look'}
          className="flex absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-[120] w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 dark:bg-[#1C1B1A]/90 border border-[#E8E6E3] dark:border-[#2E2C29] items-center justify-center text-[#171717] dark:text-[#F5F2EA] hover:scale-105 active:scale-95 transition-transform shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F70]"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="button"
          onClick={() => animateTo(Math.round(posRef.current) + 1)}
          aria-label={isBn ? 'পরবর্তী লুক' : 'Next look'}
          className="flex absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-[120] w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 dark:bg-[#1C1B1A]/90 border border-[#E8E6E3] dark:border-[#2E2C29] items-center justify-center text-[#171717] dark:text-[#F5F2EA] hover:scale-105 active:scale-95 transition-transform shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F70]"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {looks.map((look, idx) => {
          const offset = wrapOffset(idx - position, totalLooks);
          const abs = Math.abs(offset);
          const x = offset * spacing;
          const scale = isMobile ? 1 - Math.min(abs, 2.2) * 0.13 : 1 - Math.min(abs, 2.4) * 0.16;
          const blur = isMobile ? Math.min(abs, 2) * 0.55 : Math.min(abs, 2) * 1.8;
          const opacity = isMobile
            ? abs > 2.35
              ? 0
              : Math.max(0.62, 1 - Math.min(abs, 2) * 0.13)
            : abs > 2.7
            ? 0
            : Math.max(0.45, 1 - Math.min(abs, 2.5) * 0.2);
          const zIndex = 100 - Math.round(abs * 10);
          const isCenter = abs < 0.35;

          return (
            <div
              key={look.id}
              onClick={() => {
                if (abs > 0.35) animateTo(posRef.current + offset);
              }}
              style={{
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                left: '50%',
                bottom: 6,
                marginLeft: `-${cardWidth / 2}px`,
                transform: `translate3d(${x}px, 0, 0) scale(${scale})`,
                transformOrigin: '50% 100%',
                filter: blur > 0.15 ? `blur(${blur}px)` : 'none',
                opacity,
                zIndex,
              }}
              className="absolute will-change-transform"
            >
              <div
                className={`relative w-full h-full rounded-[16px] sm:rounded-[18px] overflow-hidden bg-[#E8E6E3] dark:bg-[#242220] transition-shadow ${
                  isCenter ? 'shadow-lg ring-1 ring-black/10 dark:ring-white/15' : 'shadow-sm'
                }`}
              >
                <img
                  src={look.image}
                  alt={look.name}
                  loading="eager"
                  draggable={false}
                  className="w-full h-full object-cover object-[50%_15%] pointer-events-none"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Indicators & Active Look Breakdown */}
      <div className="px-4 sm:px-6">
        <div className="flex items-center justify-center gap-1.5 mt-4">
          {looks.map((look, idx) => (
            <button
              key={look.id}
              type="button"
              aria-label={`${isBn ? 'লুক' : 'Look'} ${idx + 1}: ${look.name}`}
              onClick={() => {
                const diff = wrapOffset(idx - Math.round(posRef.current), totalLooks);
                animateTo(Math.round(posRef.current) + diff);
              }}
              className={`h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D7E] ${
                idx === activeIdx
                  ? 'w-6 bg-[#C86D7E] dark:bg-[#C98A94]'
                  : 'w-2 bg-[#B8A99A]/50 hover:bg-[#171717]/40 dark:hover:bg-[#F5F2EA]/50'
              }`}
            />
          ))}
        </div>

        <div className="max-w-xs mx-auto mt-2.5 h-1 bg-[#E8E6E3] dark:bg-[#2E2C29] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#171717] dark:bg-[#F5F2EA] transition-transform duration-300 rounded-full"
            style={{ width: `${100 / totalLooks}%`, transform: `translateX(${activeIdx * 100}%)` }}
          />
        </div>

        <div className="max-w-2xl mx-auto mt-7 border-t-2 border-[#171717] dark:border-[#F5F2EA] pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="text-[20px] sm:text-[22px] font-bold text-[#171717] dark:text-[#F5F2EA]">
                {activeLook.name}
              </h3>
              <p className="text-xs text-[#171717]/65 dark:text-[#F5F2EA]/65 mt-0.5">{activeLook.subtitle}</p>
            </div>
            <span className="text-xs font-medium text-[#171717]/70 dark:text-[#F5F2EA]/70 whitespace-nowrap tabular-nums">
              {isBn ? `${activeLook.items.length}টি আইটেম` : `${activeLook.items.length} items`}
            </span>
          </div>

          {!activeLook.allowIndividualPurchase && (
            <div className="mb-3 px-3.5 py-2 rounded-lg bg-[#D8A0A8]/20 border border-[#D8A0A8]/50 text-xs flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#F43F70] shrink-0" />
              <span>
                {isBn
                  ? 'এই লুকটি শুধুমাত্র সম্পূর্ণ বান্ডেল হিসেবে অর্ডার করা যাবে।'
                  : 'Available as a complete bundle set only.'}
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            {activeLook.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 p-2.5 rounded-xl border bg-white dark:bg-[#1C1B1A] border-[#E8E6E3] dark:border-[#2E2C29]"
              >
                <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-[#F5F2EA]">
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{ objectPosition: item.crop }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-[#171717]/55 dark:text-[#F5F2EA]/55">
                    {item.brand}
                  </p>
                  <p className="text-sm font-semibold text-[#171717] dark:text-[#F5F2EA] truncate">{item.title}</p>
                  <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                    <span className="text-sm font-bold text-[#171717] dark:text-[#F5F2EA]">
                      {formatTaka(item.price, language)}
                    </span>
                    {item.originalPrice && (
                      <span className="text-xs line-through text-[#171717]/45 dark:text-[#F5F2EA]/45">
                        {formatTaka(item.originalPrice, language)}
                      </span>
                    )}
                  </div>
                </div>
                {activeLook.allowIndividualPurchase && (
                  <button
                    type="button"
                    onClick={() => openSizePicker([item], false)}
                    aria-label={`${item.title} ${isBn ? 'ব্যাগে যোগ করুন' : 'Add to Cart'}`}
                    className="w-9 h-9 rounded-full border border-[#171717] dark:border-[#F5F2EA] flex items-center justify-center text-[#171717] dark:text-[#F5F2EA] hover:bg-black hover:text-white hover:border-black transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F70]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 p-4 rounded-2xl bg-white dark:bg-[#1C1B1A] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-2.5 text-xs tabular-nums">
            <div className="flex items-center justify-between">
              <span className="opacity-70">{isBn ? 'মোট আলাদা মূল্য:' : 'Individual Total:'}</span>
              <span className="line-through opacity-60">{formatTaka(individualTotal, language)}</span>
            </div>
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
              <span>
                {isBn
                  ? `বান্ডেল সাশ্রয় (${activeLook.bundleDiscountPercent}%):`
                  : `Bundle Savings (${activeLook.bundleDiscountPercent}%):`}
              </span>
              <span>-{formatTaka(bundleSavings, language)}</span>
            </div>
            <div className="flex items-center justify-between text-base font-bold pt-1 border-t border-[#E6E1D8] dark:border-[#2C2926]">
              <span>{isBn ? 'বান্ডেল মূল্য:' : 'Bundle Price:'}</span>
              <span className="text-[#C86D7E] dark:text-[#D8A0A8]">{formatTaka(bundlePrice, language)}</span>
            </div>
            <button
              type="button"
              onClick={() => openSizePicker(activeLook.items, true)}
              className="mt-2 w-full py-3 rounded-full bg-[#C86D7E] hover:bg-[#B35869] dark:bg-[#B87681] dark:hover:bg-[#A6636F] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <ShoppingBag className="w-4 h-4" />
              {isBn
                ? `সম্পূর্ণ লুক ব্যাগে যোগ করুন (${formatTaka(bundlePrice, language)})`
                : `Add Full Look Bundle (${formatTaka(bundlePrice, language)})`}
            </button>
          </div>
        </div>
      </div>

      {/* Size Picker Dialog */}
      {sizeModalItems && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setSizeModalItems(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1C1B1A] border border-[#E8E6E3] dark:border-[#2E2C29] p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E3] dark:border-[#2E2C29]">
              <h4 className="text-base font-bold">{isBn ? 'প্রতিটি পণ্যের সাইজ নির্বাচন করুন' : 'Select Size for Each Piece'}</h4>
              <button type="button" onClick={() => setSizeModalItems(null)} className="p-1 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4 max-h-[55vh] overflow-y-auto">
              {sizeModalItems.map((it) => (
                <div key={it.id} className="space-y-2">
                  <p className="text-xs font-bold">{it.title}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {it.sizes.map((sz) => {
                      const active = sizeSelection[it.id] === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSizeSelection((prev) => ({ ...prev, [it.id]: sz }))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#171717] text-white dark:bg-[#F5F2EA] dark:text-[#171717] border-[#171717]'
                              : 'border-[#E8E6E3] dark:border-[#2E2C29] hover:border-[#B8A99A]'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => addLookItemsDirect(sizeModalItems, sizeSelection, isBundleSelection)}
              className="w-full py-2.5 rounded-full bg-[#F43F70] text-white text-sm font-semibold hover:opacity-95"
            >
              {isBn ? 'নিশ্চিত করে ব্যাগে যোগ করুন' : 'Confirm & Add to Bag'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
