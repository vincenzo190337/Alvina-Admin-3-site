import React, { useEffect, useMemo, useState } from 'react';
import { BeautyService, Product } from '../../../types';
import { beautyOpsApi } from '../../../services/beauty/beautyOpsApi';
import { syncProductSaveToServer } from '../../../services/api/backendSyncService';
import { AlertTriangle, Boxes, Package, Plus, X } from 'lucide-react';

interface BeautyInventoryViewProps {
  products: Product[];
  services: BeautyService[];
  lang: 'en' | 'bn';
  onSaveProduct?: (product: Product) => Promise<{ success: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const DEFAULT_PARLOUR_CATEGORIES = [
  'Parlour Retail & Care',
  'Facial & Spa Serum',
  'Hair Treatment & Keratin',
  'Bridal Makeup Kit',
  'Manicure, Pedicure & Waxing',
  'Parlour Tools & Consumable',
];

export const BeautyInventoryView: React.FC<BeautyInventoryViewProps> = ({
  products,
  services,
  lang,
  onSaveProduct,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [serverProducts, setServerProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [consumables, setConsumables] = useState<any[]>([]);

  const [adjustProductId, setAdjustProductId] = useState('');
  const [adjustDelta, setAdjustDelta] = useState(1);
  const [adjustReason, setAdjustReason] = useState('Parlour usage / restock');

  const [consumableForm, setConsumableForm] = useState({
    serviceId: services[0]?.id || '',
    productId: '',
    quantityPerSession: 1,
    unit: 'pcs',
  });

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [newProdForm, setNewProdForm] = useState({
    name: '',
    sku: '',
    category: 'Parlour Retail & Care',
    brand: 'ALVINA Parlour',
    buyingPrice: '',
    price: '',
    stock: '10',
    lowStockThreshold: '5',
    volume: '100 ml',
    expiryDate: '',
    image: '',
    parlourConsumable: true,
    showOnWebsite: false,
    description: '',
  });

  const loadInventory = async () => {
    const res = await beautyOpsApi.getInventory();
    if (res.ok && res.data) {
      setServerProducts(Array.isArray(res.data.products) ? res.data.products : []);
      setMovements(Array.isArray(res.data.movements) ? res.data.movements : []);
      setConsumables(Array.isArray(res.data.consumables) ? res.data.consumables : []);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const beautyItems = useMemo(() => {
    const byId = new Map<number, Product>();
    for (const p of serverProducts) {
      byId.set(Number(p.id), p);
    }
    for (const p of products) {
      byId.set(Number(p.id), p);
    }
    return Array.from(byId.values()).filter(
      (p) =>
        String((p as any).division || p.productDivision || '').toLowerCase() === 'beauty parlour' ||
        String(p.category || '').toLowerCase().includes('parlour') ||
        Boolean((p as any).parlourConsumable)
    );
  }, [serverProducts, products]);

  const lowStockCount = beautyItems.filter((p) => Number(p.stock || 0) <= Number((p as any).lowStockThreshold ?? 5)).length;

  const handleCreateParlourProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProdForm.name.trim();
    if (!trimmedName) {
      onNotify?.('error', isBn ? 'প্রোডাক্টের নাম লিখুন।' : 'Please enter a product name.');
      return;
    }

    const buyingPrice = Math.max(0, Number(newProdForm.buyingPrice) || 0);
    const sellingPrice = Math.max(0, Number(newProdForm.price) || buyingPrice);
    const stock = Math.max(0, Number(newProdForm.stock) || 0);
    const lowStockThreshold = Math.max(1, Number(newProdForm.lowStockThreshold) || 5);
    const generatedSku = newProdForm.sku.trim() || `ALV-BP-${Date.now().toString().slice(-5)}`;

    const productPayload: Product = {
      id: Date.now(),
      name: trimmedName,
      category: (newProdForm.category || 'Parlour Retail & Care') as any,
      sku: generatedSku,
      description:
        newProdForm.description.trim() ||
        `${trimmedName} — ALVINA Beauty Parlour product (${newProdForm.volume || 'Standard'}).`,
      price: sellingPrice,
      offer: 0,
      stock,
      costPrice: buyingPrice,
      buyingPrice,
      image: newProdForm.image.trim() || '/assets/aistudio/alvina_skincare_serum.png',
      status: stock > 0 ? 'Active' : 'Out of stock',
      brand: newProdForm.brand.trim() || 'ALVINA Parlour',
      volume: newProdForm.volume.trim() || 'Standard',
      expiryDate: newProdForm.expiryDate || undefined,
      productDivision: 'Beauty Parlour',
      parlourConsumable: newProdForm.parlourConsumable,
      lowStockThreshold,
      showOnWebsite: newProdForm.showOnWebsite,
      homepageVisible: newProdForm.showOnWebsite,
    };

    setIsSavingProduct(true);
    try {
      if (onSaveProduct) {
        const res = await onSaveProduct(productPayload);
        if (!res.success) {
          onNotify?.('error', res.error || 'Could not save Beauty Parlour product.');
          return;
        }
      } else {
        const res = await syncProductSaveToServer(productPayload, 'Beauty Parlour', 'Admin');
        if (!res.ok) {
          onNotify?.('error', res.error || 'Could not save Beauty Parlour product.');
          return;
        }
      }

      setServerProducts((prev) => [productPayload, ...prev.filter((p) => p.id !== productPayload.id)]);
      setIsAddModalOpen(false);
      setNewProdForm({
        name: '',
        sku: '',
        category: 'Parlour Retail & Care',
        brand: 'ALVINA Parlour',
        buyingPrice: '',
        price: '',
        stock: '10',
        lowStockThreshold: '5',
        volume: '100 ml',
        expiryDate: '',
        image: '',
        parlourConsumable: true,
        showOnWebsite: false,
        description: '',
      });
      await loadInventory();
      if (!onSaveProduct) {
        onNotify?.(
          'success',
          isBn ? `${trimmedName} পার্লার ইনভেন্টরিতে যোগ হয়েছে।` : `${trimmedName} added to Beauty Parlour inventory.`
        );
      }
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProductId || !adjustDelta) return;
    const res = await beautyOpsApi.adjustInventory({
      productId: adjustProductId,
      delta: adjustDelta,
      reason: adjustReason,
    });
    if (res.ok) {
      onNotify?.('success', 'Beauty inventory updated.');
      await loadInventory();
    } else {
      onNotify?.('error', res.error || 'Inventory adjustment failed.');
    }
  };

  const handleLinkConsumable = async (e: React.FormEvent) => {
    e.preventDefault();
    const prod = beautyItems.find((p) => String(p.id) === String(consumableForm.productId));
    if (!consumableForm.serviceId || !prod) return;
    const res = await beautyOpsApi.saveConsumable({
      ...consumableForm,
      productName: prod.name,
    });
    if (res.ok && res.data) {
      setConsumables(Array.isArray(res.data.consumables) ? res.data.consumables : []);
      onNotify?.('success', 'Service consumable rule saved.');
    } else {
      onNotify?.('error', res.error || 'Failed to save consumable rule.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)]">
            {isBn ? 'বিউটি পার্লার ইনভেন্টরি ও পণ্য' : 'Parlour Inventory & Products'}
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'বিউটি পার্লারের রিটেইল ও সার্ভিস কনজিউমেবল পণ্য যোগ করুন এবং স্টক ম্যানেজ করুন।'
              : 'Add and manage Beauty Parlour retail & service consumable products. Prevents negative stock.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            {isBn ? 'মোট পণ্য:' : 'Items:'} {beautyItems.length}
          </span>
          <span className="px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 inline-flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> {isBn ? 'লো স্টক:' : 'Low Stock:'} {lowStockCount}
          </span>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--admin-accent)] hover:opacity-90 text-white keep-white text-xs font-bold cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'পার্লার পণ্য যোগ করুন' : 'Add Parlour Product'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 overflow-x-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Package className="w-4 h-4" /> {isBn ? 'পার্লার স্টক তালিকা' : 'Parlour Stock List'}
            </h3>
          </div>
          {beautyItems.length === 0 ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'এখনো কোনো বিউটি পার্লার পণ্য যোগ করা হয়নি। উপরের বাটনে ক্লিক করে নতুন পণ্য যোগ করুন।'
                  : 'No Beauty Parlour products added yet. Click "Add Parlour Product" to add retail or consumable items.'}
              </p>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--admin-accent)] text-white keep-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'প্রথম পার্লার পণ্য যোগ করুন' : 'Add First Parlour Product'}</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[11px]">
                  <th className="py-2 px-2">{isBn ? 'পণ্য' : 'Product'}</th>
                  <th className="py-2 px-2">SKU</th>
                  <th className="py-2 px-2">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="py-2 px-2">{isBn ? 'স্টক' : 'Stock'}</th>
                  <th className="py-2 px-2">{isBn ? 'ক্রয় মূল্য' : 'Unit Cost'}</th>
                  <th className="py-2 px-2">{isBn ? 'বিক্রয় মূল্য' : 'Sell Price'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {beautyItems.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-2">
                      <div className="font-semibold">{p.name}</div>
                      {(p.brand || p.volume) && (
                        <div className="text-[10px] text-[var(--admin-text-muted)]">
                          {[p.brand, p.volume].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-2 font-mono">{p.sku}</td>
                    <td className="py-2 px-2 text-[11px]">{p.category}</td>
                    <td className="py-2 px-2 font-bold">{p.stock}</td>
                    <td className="py-2 px-2">৳{Number(p.costPrice || p.buyingPrice || 0).toLocaleString()}</td>
                    <td className="py-2 px-2 font-semibold">৳{Number(p.price || 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="space-y-4">
          <form onSubmit={handleAdjust} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Boxes className="w-4 h-4" /> Adjust Parlour Stock
            </h3>
            <select
              value={adjustProductId}
              onChange={(e) => setAdjustProductId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            >
              <option value="">Select Beauty Item</option>
              {beautyItems.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name} (Stock: {p.stock})
                </option>
              ))}
            </select>
            <input
              type="number"
              value={adjustDelta}
              onChange={(e) => setAdjustDelta(Number(e.target.value || 0))}
              placeholder="+ Restock or - Deduction"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <input
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="Reason"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              Apply Stock Movement
            </button>
          </form>

          <form onSubmit={handleLinkConsumable} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Link Service Consumable
            </h3>
            <select
              value={consumableForm.serviceId}
              onChange={(e) => setConsumableForm({ ...consumableForm, serviceId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.nameEn}</option>
              ))}
            </select>
            <select
              value={consumableForm.productId}
              onChange={(e) => setConsumableForm({ ...consumableForm, productId: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            >
              <option value="">Select Consumable Product</option>
              {beautyItems.map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={consumableForm.quantityPerSession}
                onChange={(e) => setConsumableForm({ ...consumableForm, quantityPerSession: Number(e.target.value || 1) })}
                className="px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              />
              <input
                value={consumableForm.unit}
                onChange={(e) => setConsumableForm({ ...consumableForm, unit: e.target.value })}
                placeholder="ml / pcs"
                className="px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
              />
            </div>
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold border border-[var(--admin-border)] cursor-pointer">
              Link Consumable ({consumables.length})
            </button>
          </form>
        </div>
      </div>

      {movements.length > 0 && (
        <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 overflow-x-auto">
          <h3 className="text-sm font-bold mb-2">Recent Beauty Stock Movements</h3>
          <div className="space-y-1.5 text-xs">
            {movements.slice(0, 10).map((m) => (
              <div key={m.id} className="flex justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                <span>{m.productName} ({m.type}) — {m.reason}</span>
                <span className="font-mono font-bold">{m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange} (Now: {m.newStock})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <div
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <form
            onSubmit={handleCreateParlourProduct}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-5 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  {isBn ? 'নতুন বিউটি পার্লার পণ্য যোগ করুন' : 'Add Beauty Parlour Product'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'পার্লার বিলিং, স্টক এবং সার্ভিস কনজিউমেবলে ব্যবহারের জন্য সরাসরি যোগ হবে।'
                    : 'Synced immediately to Beauty Parlour inventory and retail billing.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'পণ্যের নাম *' : 'Product Name *'}
                </label>
                <input
                  required
                  value={newProdForm.name}
                  onChange={(e) => setNewProdForm({ ...newProdForm, name: e.target.value })}
                  placeholder={isBn ? 'যেমন: কেরাটিন হেয়ার স্পা মাস্ক' : 'e.g. Keratin Hair Spa Mask'}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'SKU / কোড (ফাঁকা রাখলে অটো)' : 'SKU / Code (auto if empty)'}
                </label>
                <input
                  value={newProdForm.sku}
                  onChange={(e) => setNewProdForm({ ...newProdForm, sku: e.target.value })}
                  placeholder="ALV-BP-101"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'ক্যাটাগরি' : 'Category'}
                </label>
                <select
                  value={newProdForm.category}
                  onChange={(e) => setNewProdForm({ ...newProdForm, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
                >
                  {DEFAULT_PARLOUR_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'ব্র্যান্ড' : 'Brand'}
                </label>
                <input
                  value={newProdForm.brand}
                  onChange={(e) => setNewProdForm({ ...newProdForm, brand: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'পরিমাণ / ইউনিট (যেমন 250 ml)' : 'Volume / Unit (e.g. 250 ml)'}
                </label>
                <input
                  value={newProdForm.volume}
                  onChange={(e) => setNewProdForm({ ...newProdForm, volume: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'ক্রয় মূল্য / খরচ (৳)' : 'Unit Cost / Buying Price (৳)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={newProdForm.buyingPrice}
                  onChange={(e) => setNewProdForm({ ...newProdForm, buyingPrice: e.target.value })}
                  placeholder="650"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'রিটেইল বিক্রয় মূল্য (৳)' : 'Selling Price (৳)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={newProdForm.price}
                  onChange={(e) => setNewProdForm({ ...newProdForm, price: e.target.value })}
                  placeholder="950"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'প্রাথমিক স্টক সংখ্যা' : 'Opening Stock Qty'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={newProdForm.stock}
                  onChange={(e) => setNewProdForm({ ...newProdForm, stock: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'লো-স্টক অ্যালার্ট সীমা' : 'Low Stock Threshold'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={newProdForm.lowStockThreshold}
                  onChange={(e) => setNewProdForm({ ...newProdForm, lowStockThreshold: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'মেয়াদ উত্তীর্ণ তারিখ' : 'Expiry Date (Optional)'}
                </label>
                <input
                  type="date"
                  value={newProdForm.expiryDate}
                  onChange={(e) => setNewProdForm({ ...newProdForm, expiryDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
                />
              </div>

              <div>
                <label className="font-semibold text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'ছবির লিংক (ঐচ্ছিক)' : 'Image URL (Optional)'}
                </label>
                <input
                  value={newProdForm.image}
                  onChange={(e) => setNewProdForm({ ...newProdForm, image: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)]"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProdForm.parlourConsumable}
                    onChange={(e) => setNewProdForm({ ...newProdForm, parlourConsumable: e.target.checked })}
                  />
                  <span>{isBn ? 'সার্ভিস কনজিউমেবল হিসেবে ব্যবহারযোগ্য' : 'Track as Service Consumable'}</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newProdForm.showOnWebsite}
                    onChange={(e) => setNewProdForm({ ...newProdForm, showOnWebsite: e.target.checked })}
                  />
                  <span>{isBn ? 'ওয়েবসাইট স্টোরে দেখান' : 'Also Show on Website'}</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isSavingProduct}
                className="px-5 py-2 rounded-xl bg-[var(--admin-accent)] text-white keep-white font-bold cursor-pointer disabled:opacity-50"
              >
                {isSavingProduct
                  ? isBn
                    ? 'সেভ হচ্ছে...'
                    : 'Saving...'
                  : isBn
                  ? 'পণ্য সেভ করুন'
                  : 'Save Parlour Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
