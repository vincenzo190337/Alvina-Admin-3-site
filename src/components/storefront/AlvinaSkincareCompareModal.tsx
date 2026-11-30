import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  GitCompareArrows,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { AlvinaProduct, formatTaka, getLocalizedProduct } from './alvinaWebsiteData';

interface AlvinaSkincareCompareModalProps {
  open: boolean;
  onClose: () => void;
  onSelectProduct: (product: AlvinaProduct) => void;
  onBuyNow: (product: AlvinaProduct, size: string) => void;
}

export const AlvinaSkincareCompareModal: React.FC<AlvinaSkincareCompareModalProps> = ({
  open,
  onClose,
  onSelectProduct,
  onBuyNow,
}) => {
  const {
    language,
    catalog,
    compareSkincareIds,
    toggleCompareSkincare,
    clearCompareSkincare,
    addToCart,
    reviewsByProduct,
    getEffectiveStock,
  } = useAlvinaWebsite();

  const isBn = language === 'bn';
  const [showDiffOnly, setShowDiffOnly] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const skincareCatalog = useMemo(
    () => catalog.filter((item) => item.department === 'skincare'),
    [catalog]
  );

  const comparedItems = useMemo(
    () =>
      compareSkincareIds
        .map((id) => skincareCatalog.find((p) => p.id === id))
        .filter((p): p is AlvinaProduct => Boolean(p)),
    [compareSkincareIds, skincareCatalog]
  );

  const availableToAdd = useMemo(
    () => skincareCatalog.filter((p) => !compareSkincareIds.includes(p.id)),
    [skincareCatalog, compareSkincareIds]
  );

  const rows = useMemo(() => {
    const formatRating = (p: AlvinaProduct) => {
      const revs = reviewsByProduct[p.id] || [];
      if (!revs.length) return isBn ? 'নতুন (০ রিভিউ)' : 'New (0 reviews)';
      const avg = (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1);
      return `${avg} ★ (${revs.length})`;
    };

    const formatStock = (p: AlvinaProduct) => {
      const stock = getEffectiveStock(p);
      if (stock <= 0) return isBn ? 'স্টক শেষ' : 'Out of Stock';
      if (stock <= 5) return isBn ? `সীমিত স্টক (${stock}টি)` : `Low Stock (${stock} left)`;
      return isBn ? `স্টকে আছে (${stock}টি)` : `In Stock (${stock})`;
    };

    const baseRows = [
      {
        key: 'brand',
        label: isBn ? 'ব্র্যান্ড' : 'Brand',
        values: comparedItems.map((p) => getLocalizedProduct(p, language).brand || 'ALVINA'),
      },
      {
        key: 'category',
        label: isBn ? 'ক্যাটাগরি' : 'Category',
        values: comparedItems.map((p) => getLocalizedProduct(p, language).categoryLabel || p.category),
      },
      {
        key: 'price',
        label: isBn ? 'মূল্য ও ছাড়' : 'Price & Discount',
        values: comparedItems.map((p) => {
          const disc =
            p.originalPrice && p.originalPrice > p.price
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
              : 0;
          return disc > 0
            ? `${formatTaka(p.price, language)} (-${disc}% / ${formatTaka(p.originalPrice!, language)})`
            : formatTaka(p.price, language);
        }),
      },
      {
        key: 'rating',
        label: isBn ? 'কাস্টমার রেটিং' : 'Customer Rating',
        values: comparedItems.map(formatRating),
      },
      {
        key: 'stock',
        label: isBn ? 'স্টক অবস্থা' : 'Availability',
        values: comparedItems.map(formatStock),
      },
      {
        key: 'volume',
        label: isBn ? 'ভলিউম / সাইজ' : 'Volume / Size',
        values: comparedItems.map((p) => p.volume || (p.sizes?.length ? p.sizes.join(', ') : 'Standard')),
      },
      {
        key: 'skinType',
        label: isBn ? 'ত্বকের ধরন' : 'Skin Type',
        values: comparedItems.map((p) => p.skinType || (isBn ? 'সব ধরনের ত্বক' : 'All Skin Types')),
      },
      {
        key: 'ingredients',
        label: isBn ? 'মূল উপাদান' : 'Key Ingredients',
        values: comparedItems.map((p) => getLocalizedProduct(p, language).ingredients || '—'),
      },
      {
        key: 'benefits',
        label: isBn ? 'কার্যকারিতা ও উপকারিতা' : 'Key Benefits',
        values: comparedItems.map((p) => {
          const loc = getLocalizedProduct(p, language);
          return loc.benefits && loc.benefits.length > 0 ? loc.benefits.join(' • ') : loc.description || '—';
        }),
      },
      {
        key: 'howToUse',
        label: isBn ? 'ব্যবহারবিধি' : 'How to Use',
        values: comparedItems.map((p) => getLocalizedProduct(p, language).howToUse || '—'),
      },
      {
        key: 'precautions',
        label: isBn ? 'সতর্কতা' : 'Precautions',
        values: comparedItems.map((p) => getLocalizedProduct(p, language).precautions || '—'),
      },
      {
        key: 'authenticity',
        label: isBn ? 'অথেনটিসিটি' : 'Authenticity',
        values: comparedItems.map(
          (p) =>
            getLocalizedProduct(p, language).authenticity ||
            (isBn ? '১০০% আসল ও ডার্মাটোলজিস্ট টেস্টেড' : '100% Authentic & Quality Verified')
        ),
      },
    ];

    if (!showDiffOnly || comparedItems.length < 2) return baseRows;
    return baseRows.filter((row) => new Set(row.values.map((v) => v.trim().toLowerCase())).size > 1);
  }, [comparedItems, showDiffOnly, language, isBn, reviewsByProduct, getEffectiveStock]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[92vh] rounded-2xl bg-[#FFFFFF] dark:bg-[#171615] text-[#171717] dark:text-[#F5F2EA] border border-[#E6E1D8] dark:border-[#2C2926] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#1C1B1A] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#C86D7E]/15 text-[#C86D7E] dark:text-[#D8A0A8] flex items-center justify-center">
              <GitCompareArrows className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                {isBn ? 'স্কিনকেয়ার প্রোডাক্ট তুলনা' : 'Skincare Product Comparison'}
              </h2>
              <p className="text-[11px] opacity-70 tabular-nums">
                {isBn
                  ? `সর্বোচ্চ ৪টি স্কিনকেয়ার পণ্য পাশাপাশি তুলনা করুন (${comparedItems.length}/4 নির্বাচিত)`
                  : `Compare up to 4 skincare formulas side by side (${comparedItems.length}/4 selected)`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {comparedItems.length >= 2 && (
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#22201E] text-xs font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showDiffOnly}
                  onChange={(e) => setShowDiffOnly(e.target.checked)}
                  className="accent-[#C86D7E] rounded"
                />
                <span>{isBn ? 'শুধু পার্থক্য দেখুন' : 'Show differences only'}</span>
              </label>
            )}

            {comparedItems.length > 0 && (
              <button
                type="button"
                onClick={clearCompareSkincare}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isBn ? 'সব মুছুন' : 'Clear All'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isBn ? 'বন্ধ করুন' : 'Close comparison'}
              className="p-2 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] hover:bg-[#EFECE6] dark:hover:bg-[#2A2724] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Add skincare selector bar */}
        {comparedItems.length < 4 && availableToAdd.length > 0 && (
          <div className="px-4 sm:px-6 py-2.5 border-b border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA]/60 dark:bg-[#1E1D1B] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium opacity-80 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C86D7E]" />
              {isBn
                ? `তুলনায় আরও পণ্য যোগ করুন (বাকি ${4 - comparedItems.length}টি স্লট):`
                : `Add skincare product to compare (${4 - comparedItems.length} slots open):`}
            </span>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) toggleCompareSkincare(e.target.value);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#22201E] text-xs font-medium outline-none max-w-xs"
            >
              <option value="">
                {isBn ? '+ স্কিনকেয়ার পণ্য নির্বাচন করুন...' : '+ Select skincare product to add...'}
              </option>
              {availableToAdd.map((item) => {
                const loc = getLocalizedProduct(item, language);
                return (
                  <option key={item.id} value={item.id}>
                    {loc.name} — {formatTaka(item.price, language)}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {/* Comparison Body */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          {comparedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <GitCompareArrows className="w-10 h-10 mx-auto text-[#C86D7E] opacity-75" />
              <h3 className="text-base font-bold">
                {isBn ? 'তুলনার জন্য এখনো কোনো স্কিনকেয়ার পণ্য নির্বাচিত হয়নি' : 'No skincare products selected yet'}
              </h3>
              <p className="text-xs opacity-70 max-w-md mx-auto">
                {isBn
                  ? 'উপরের ড্রপডাউন থেকে অথবা প্রোডাক্ট কার্ডের তুলনা আইকনে ক্লিক করে ২ থেকে ৪টি স্কিনকেয়ার পণ্য যোগ করুন।'
                  : 'Use the selector above or click the Compare button on any skincare card to compare 2–4 products side by side.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs min-w-[640px]">
                <thead>
                  <tr>
                    <th className="w-36 sm:w-44 align-top p-3 border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#1C1B1A] font-semibold">
                      {isBn ? 'বৈশিষ্ট্য' : 'Specification'}
                    </th>
                    {comparedItems.map((item) => {
                      const loc = getLocalizedProduct(item, language);
                      const effStock = getEffectiveStock(item);
                      const revs = reviewsByProduct[item.id] || [];
                      const avg = revs.length
                        ? (revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1)
                        : null;
                      return (
                        <th
                          key={item.id}
                          className="min-w-[200px] max-w-[260px] align-top p-3 border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#1A1918] font-normal"
                        >
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => toggleCompareSkincare(item.id)}
                              title={isBn ? 'তালিকা থেকে সরান' : 'Remove'}
                              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-[#FAF8F4]/90 dark:bg-[#171615]/90 border border-[#E6E1D8] dark:border-[#2C2926] flex items-center justify-center hover:text-rose-600 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <div
                              onClick={() => onSelectProduct(item)}
                              className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F5F2EA] dark:bg-[#22201E] mb-2.5 cursor-pointer"
                            >
                              <img
                                src={item.images[0]}
                                alt={loc.name}
                                className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                            <p className="text-[11px] opacity-60 truncate">{loc.brand}</p>
                            <button
                              type="button"
                              onClick={() => onSelectProduct(item)}
                              className="text-left text-sm font-bold leading-snug hover:text-[#C86D7E] transition-colors line-clamp-2 cursor-pointer"
                            >
                              {loc.name}
                            </button>
                            <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                              <span className="text-sm font-bold text-[#C86D7E] dark:text-[#D8A0A8]">
                                {formatTaka(item.price, language)}
                              </span>
                              {item.originalPrice && item.originalPrice > item.price && (
                                <span className="text-[11px] line-through opacity-50">
                                  {formatTaka(item.originalPrice, language)}
                                </span>
                              )}
                            </div>
                            {avg && (
                              <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium tabular-nums">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span>{avg}</span>
                                <span className="opacity-70">({revs.length})</span>
                              </div>
                            )}
                            <div className="mt-3 grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                disabled={effStock <= 0}
                                onClick={() => onBuyNow(loc, item.sizes[0] || 'Standard')}
                                className="py-1.5 px-2 rounded-lg bg-[#C86D7E] hover:bg-[#B35869] disabled:opacity-45 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Zap className="w-3 h-3" />
                                <span>{isBn ? 'কিনুন' : 'Buy'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={effStock <= 0}
                                onClick={() =>
                                  addToCart({
                                    productId: item.id,
                                    erpProductId: item.erpId,
                                    sku: item.sku,
                                    name: loc.name,
                                    brand: loc.brand,
                                    department: item.department,
                                    image: item.images[0],
                                    price: item.price,
                                    originalPrice: item.originalPrice,
                                    size: item.sizes[0] || 'Standard',
                                    color: loc.colors?.[0],
                                  })
                                }
                                className="py-1.5 px-2 rounded-lg border border-[#171717]/25 dark:border-[#F5F2EA]/30 hover:bg-[#171717] hover:text-white dark:hover:bg-[#F5F2EA] dark:hover:text-[#171717] disabled:opacity-45 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>{isBn ? 'ব্যাগ' : 'Add'}</span>
                              </button>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                    {comparedItems.length < 4 && availableToAdd.length > 0 && (
                      <th className="min-w-[170px] align-middle p-3 border border-dashed border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4]/50 dark:bg-[#1A1918]/40 text-center">
                        <div className="space-y-2">
                          <div className="w-9 h-9 rounded-full border border-dashed border-[#C86D7E]/50 text-[#C86D7E] mx-auto flex items-center justify-center">
                            <Plus className="w-4 h-4" />
                          </div>
                          <p className="text-[11px] font-medium opacity-70">
                            {isBn ? 'আরও একটি পণ্য যোগ করুন' : 'Add Product'}
                          </p>
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) toggleCompareSkincare(e.target.value);
                            }}
                            className="w-full px-2 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FFFFFF] dark:bg-[#22201E] text-[11px] font-medium outline-none"
                          >
                            <option value="">{isBn ? 'বাছাই করুন...' : 'Choose...'}</option>
                            {availableToAdd.map((item) => (
                              <option key={item.id} value={item.id}>
                                {getLocalizedProduct(item, language).name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={comparedItems.length + 2}
                        className="p-8 text-center border border-[#E6E1D8] dark:border-[#2C2926] opacity-70"
                      >
                        {isBn
                          ? 'নির্বাচিত পণ্যগুলোর সব বৈশিষ্ট্য একই রকম।'
                          : 'All displayed attributes are identical across the selected products.'}
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr key={row.key} className="hover:bg-[#FAF8F4]/70 dark:hover:bg-[#1E1D1B]">
                        <td className="p-3 border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#1C1B1A] font-semibold align-top">
                          {row.label}
                        </td>
                        {row.values.map((val, idx) => (
                          <td
                            key={`${row.key}-${idx}`}
                            className={`p-3 border border-[#E6E1D8] dark:border-[#2C2926] align-top leading-relaxed ${
                              row.key === 'price' || row.key === 'rating' || row.key === 'stock' ? 'tabular-nums font-medium' : ''
                            }`}
                          >
                            {row.key === 'authenticity' ? (
                              <span className="inline-flex items-start gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span>{val}</span>
                              </span>
                            ) : (
                              val
                            )}
                          </td>
                        ))}
                        {comparedItems.length < 4 && availableToAdd.length > 0 && (
                          <td className="p-3 border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4]/30 dark:bg-[#1A1918]/20 text-center opacity-35">
                            —
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                  <tr>
                    <td className="p-3 border border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#1C1B1A] font-semibold">
                      {isBn ? 'বিস্তারিত' : 'Details'}
                    </td>
                    {comparedItems.map((item) => (
                      <td key={`details-${item.id}`} className="p-3 border border-[#E6E1D8] dark:border-[#2C2926]">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C86D7E] hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isBn ? 'পণ্য দেখুন' : 'View Full Product'}</span>
                        </button>
                      </td>
                    ))}
                    {comparedItems.length < 4 && availableToAdd.length > 0 && (
                      <td className="p-3 border border-[#E6E1D8] dark:border-[#2C2926]" />
                    )}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#E6E1D8] dark:border-[#2C2926] bg-[#FAF8F4] dark:bg-[#1C1B1A] flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-80">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {isBn
                ? 'সকল স্কিনকেয়ার পণ্য ল্যাব-পরীক্ষিত এবং অরিজিনাল সিলসহ ডেলিভারি করা হয়।'
                : 'All skincare items are authenticity-verified and sealed at dispatch.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] font-semibold cursor-pointer"
          >
            {isBn ? 'বন্ধ করুন' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
