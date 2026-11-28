import React, { useState, useEffect } from 'react';
import { ProductVariant, ProductBundle, Product, STANDARD_SIZES, MAX_SIZES } from '../types';
import { Layers, Sparkles, Plus, Trash2, X, Check } from 'lucide-react';

interface VariantsBundlesViewProps {
  products: Product[];
  variants: ProductVariant[];
  bundles: ProductBundle[];
  onSaveVariant: (v: ProductVariant) => void;
  onDeleteVariant: (id: number) => void;
  onSaveBundle: (b: ProductBundle) => void;
  onDeleteBundle: (id: number) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  initialTab?: 'variants' | 'bundles';
  lang?: 'en' | 'bn';
}

export const VariantsBundlesView: React.FC<VariantsBundlesViewProps> = ({
  products,
  variants,
  bundles,
  onSaveVariant,
  onDeleteVariant,
  onSaveBundle,
  onDeleteBundle,
  onNotify,
  initialTab = 'variants',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'variants' | 'bundles'>(initialTab);
  const [formNotice, setFormNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Variant Form State
  const [isVariantOpen, setIsVariantOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number>(products[0]?.id || 0);
  const [variantColor, setVariantColor] = useState('Pastel Pink');
  const [variantSize, setVariantSize] = useState('38');
  const [variantSku, setVariantSku] = useState('ALV-VAR-01');
  const [variantStock, setVariantStock] = useState<number>(10);

  // Bundle Form State
  const [isBundleOpen, setIsBundleOpen] = useState(false);
  const [bundleName, setBundleName] = useState('');
  const [bundlePrice, setBundlePrice] = useState<number>(4500);
  const [regularTotal, setRegularTotal] = useState<number>(5200);
  const [selectedProdNames, setSelectedProdNames] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVariantOpen(false);
        setIsBundleOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAddVariant = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === selectedProductId) || products[0];
    if (!prod) {
      const msg = isBn ? 'অন্তত একটি প্রোডাক্ট নির্বাচন করুন।' : 'Please select a valid product.';
      setFormNotice({ type: 'error', text: msg });
      onNotify?.('error', msg);
      return;
    }
    const newVar: ProductVariant = {
      id: Date.now(),
      productId: prod.id,
      productName: prod.name,
      color: variantColor.trim(),
      size: variantSize,
      sku: variantSku.trim(),
      stock: Math.max(0, variantStock),
      priceModifier: 0,
    };
    onSaveVariant(newVar);
    setFormNotice({ type: 'success', text: isBn ? 'নতুন ভ্যারিয়েন্ট সংরক্ষণ হয়েছে।' : 'Product variant saved.' });
    onNotify?.('success', isBn ? 'ভ্যারিয়েন্ট সংরক্ষণ হয়েছে।' : 'Product variant saved.');
    setIsVariantOpen(false);
  };

  const handleAddBundle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundleName.trim() || selectedProdNames.length === 0) {
      const msg = isBn ? 'বান্ডেলের নাম ও অন্তত একটি পণ্য নির্বাচন করুন।' : 'Please enter a bundle name and select at least one product.';
      setFormNotice({ type: 'error', text: msg });
      onNotify?.('error', msg);
      return;
    }

    const newBundle: ProductBundle = {
      id: Date.now(),
      name: bundleName.trim(),
      bundlePrice: Math.max(0, bundlePrice),
      regularTotal: Math.max(0, regularTotal),
      savings: Math.max(0, regularTotal - bundlePrice),
      includedProducts: selectedProdNames,
      status: 'Active',
    };

    onSaveBundle(newBundle);
    setFormNotice({ type: 'success', text: isBn ? 'নতুন বান্ডেল সংরক্ষণ হয়েছে।' : 'Product bundle created.' });
    onNotify?.('success', isBn ? 'বান্ডেল সংরক্ষণ হয়েছে।' : 'Product bundle created.');
    setIsBundleOpen(false);
    setBundleName('');
    setSelectedProdNames([]);
  };

  const toggleBundleProduct = (name: string) => {
    setSelectedProdNames((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  return (
    <div className="space-y-6">
      {formNotice && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            formNotice.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <span>{formNotice.text}</span>
          <button type="button" onClick={() => setFormNotice(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Navigation Tabs */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {activeTab === 'variants' ? (
              <Layers className="w-5 h-5 text-[#60A5FA]" />
            ) : (
              <Sparkles className="w-5 h-5 text-[#60A5FA]" />
            )}
            <span>
              {activeTab === 'variants'
                ? isBn ? 'প্রোডাক্ট ভ্যারিয়েন্ট ম্যানেজার' : 'Product Variants Manager'
                : isBn ? 'বান্ডেল ও কম্বো বিল্ডার' : 'Bundle & Combo Builder'}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'রং ও সাইজ ভ্যারিয়েন্ট এবং ডিসকাউন্ট কম্বো প্যাক অফার পরিচালনা'
              : 'Color and size variants with SKU tracking and bundle combo pricing'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setActiveTab('variants')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'variants'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'ভ্যারিয়েন্ট' : 'Variants'} ({variants.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bundles')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'bundles'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'বান্ডেল' : 'Bundles'} ({bundles.length})
            </button>
          </div>

          {activeTab === 'variants' ? (
            <button
              type="button"
              onClick={() => setIsVariantOpen(!isVariantOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন ভ্যারিয়েন্ট' : 'New Variant'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsBundleOpen(!isBundleOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন বান্ডেল' : 'New Bundle'}</span>
            </button>
          )}
        </div>
      </div>

      {/* VARIANTS TAB */}
      {activeTab === 'variants' && (
        <div className="space-y-4">
          {isVariantOpen && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
                <h3 className="font-bold text-[var(--admin-text)] text-sm">
                  {isBn ? 'নতুন প্রোডাক্ট ভ্যারিয়েন্ট যোগ করুন' : 'Add Product Variant'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsVariantOpen(false)}
                  className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddVariant} className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">পণ্য নির্বাচন *</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">রং / কালার (Color) *</label>
                  <input
                    required
                    value={variantColor}
                    onChange={(e) => setVariantColor(e.target.value)}
                    placeholder="e.g. Royal Navy Blue"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">সাইজ (Size: 36-48 স্ট্যান্ডার্ড, 50-56 ম্যাক্স) *</label>
                  <select
                    value={variantSize}
                    onChange={(e) => setVariantSize(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <optgroup label="স্ট্যান্ডার্ড সাইজ (36 - 48)">
                      {STANDARD_SIZES.map((sz) => (
                        <option key={sz} value={sz}>
                          সাইজ {sz}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="ম্যাক্স / প্লাস সাইজ (50 - 56)">
                      {MAX_SIZES.map((sz) => (
                        <option key={sz} value={sz}>
                          ম্যাক্স সাইজ {sz}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="অন্যান্য">
                      <option value="Free Size">Free Size (বডি ৪২-৪৮)</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">ভ্যারিয়েন্ট SKU</label>
                  <input
                    value={variantSku}
                    onChange={(e) => setVariantSku(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">স্টক পরিমাণ</label>
                  <input
                    type="number"
                    min={0}
                    value={variantStock}
                    onChange={(e) => setVariantStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
                <div className="col-span-full pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                  >
                    ভ্যারিয়েন্ট সেভ করুন
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2.5 px-3">Product Name</th>
                    <th className="py-2.5 px-3">Color</th>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Variant SKU</th>
                    <th className="py-2.5 px-3">Stock Qty</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {variants.map((v) => (
                    <tr key={v.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">{v.productName}</td>
                      <td className="py-3 px-3 text-[var(--admin-soft-text)]">{v.color}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[#60A5FA]">{v.size}</td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{v.sku}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[var(--admin-text)]">
                        <span className={v.stock <= 5 ? 'text-[var(--admin-error-text)] font-bold' : ''}>
                          {v.stock} pcs
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => onDeleteVariant(v.id)}
                          className="p-1 rounded text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* BUNDLES TAB */}
      {activeTab === 'bundles' && (
        <div className="space-y-4">
          {isBundleOpen && (
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
                <h3 className="font-bold text-[var(--admin-text)] text-sm">নতুন বান্ডেল কম্বো প্যাক তৈরি</h3>
                <button
                  onClick={() => setIsBundleOpen(false)}
                  className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddBundle} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1">বান্ডেলের নাম *</label>
                    <input
                      required
                      value={bundleName}
                      onChange={(e) => setBundleName(e.target.value)}
                      placeholder="e.g. Wedding Festive Couple Duo"
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1">কম্বো অফার মূল্য (৳) *</label>
                    <input
                      type="number"
                      min={0}
                      value={bundlePrice}
                      onChange={(e) => setBundlePrice(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1">আগের মোট মূল্য (৳)</label>
                    <input
                      type="number"
                      min={0}
                      value={regularTotal}
                      onChange={(e) => setRegularTotal(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1">অন্তর্ভুক্ত প্রোডাক্ট সিলেক্ট করুন:</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {products.map((p) => {
                      const isChecked = selectedProdNames.includes(p.name);
                      return (
                        <div
                          key={p.id}
                          onClick={() => toggleBundleProduct(p.name)}
                          className={`p-2 rounded-xl border cursor-pointer transition-colors flex items-center justify-between ${
                            isChecked
                              ? 'bg-[var(--admin-soft-bg)] border-[#2563EB] text-[var(--admin-text)]'
                              : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          <span className="truncate">{p.name}</span>
                          {isChecked && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                  >
                    বান্ডেল সেভ করুন
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {bundles.map((b) => (
              <div
                key={b.id}
                className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-[var(--admin-text)] text-sm">{b.name}</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]">
                      {b.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-[var(--admin-text)]">
                    <span className="text-[11px] font-semibold text-[var(--admin-text)] block">আইটেমসমূহ:</span>
                    {b.includedProducts.map((pName, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-[var(--admin-text)]">
                        <span className="text-[#60A5FA]">✓</span>
                        <span>{pName}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--admin-border)] flex items-center justify-between">
                  <div>
                    <div className="font-mono text-lg font-bold text-[#60A5FA] tabular-nums">
                      ৳{b.bundlePrice}
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] line-through tabular-nums">
                      নরমাল: ৳{b.regularTotal}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold text-[#36c98b] bg-[var(--admin-success-bg)] px-2 py-1 rounded-lg">
                      গ্রাহক সাশ্রয়: ৳{b.savings}
                    </span>
                    <button
                      onClick={() => onDeleteBundle(b.id)}
                      className="block text-right mt-2 text-[11px] text-[var(--admin-error-text)] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
