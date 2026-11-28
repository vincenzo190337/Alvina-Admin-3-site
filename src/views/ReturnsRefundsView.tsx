import React, { useState } from 'react';
import { ReturnRefund, Product } from '../types';
import { RotateCcw, Plus, Check, X, Trash2, Search, Package, ChevronDown, Sparkles, Edit3, ArrowRight, ArrowLeftRight } from 'lucide-react';

interface ReturnsRefundsViewProps {
  returns: ReturnRefund[];
  products?: Product[];
  userRole?: string;
  onSaveReturn: (record: ReturnRefund) => void;
  onUpdateStatus: (id: number, status: ReturnRefund['status']) => void;
  onDeleteReturn: (id: number) => void;
  onNavigateToExchange?: () => void;
}

export const ReturnsRefundsView: React.FC<ReturnsRefundsViewProps> = ({
  returns,
  products = [],
  userRole = 'Admin',
  onSaveReturn,
  onUpdateStatus,
  onDeleteReturn,
  onNavigateToExchange,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [productName, setProductName] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [refundAmount, setRefundAmount] = useState<number>(1500);
  const [refundMethod, setRefundMethod] = useState<ReturnRefund['refundMethod']>('bKash');
  const [reason, setReason] = useState('');

  // Super Edit active return target
  const [editingReturn, setEditingReturn] = useState<ReturnRefund | null>(null);
  const [isSuperEditPickerOpen, setIsSuperEditPickerOpen] = useState(false);
  const [superEditSearchTerm, setSuperEditSearchTerm] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isProductPickerOpen) setIsProductPickerOpen(false);
        else if (editingReturn) setEditingReturn(null);
        else if (isFormOpen) setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isProductPickerOpen, editingReturn, isFormOpen]);

  const canSuperEdit = userRole === 'Admin' || userRole === 'Merchant';

  const categories = ['All', 'Three Piece', 'Kurti', 'Saree', 'Co-ord Set', 'Anarkali', 'Maxi & Dress'];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(productSearchTerm.toLowerCase());
    const matchesCat = selectedCategoryFilter === 'All' || p.category === selectedCategoryFilter;
    return matchesSearch && matchesCat;
  });

  const superEditFilteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(superEditSearchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(superEditSearchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(superEditSearchTerm.toLowerCase())
  );

  const handleSelectProduct = (p: Product) => {
    setSelectedProduct(p);
    setProductName(p.name);
    setRefundAmount(p.offer > 0 ? p.offer : p.price);
    setIsProductPickerOpen(false);
  };

  const handleSelectProductForEdit = (p: Product) => {
    if (editingReturn) {
      setEditingReturn({
        ...editingReturn,
        productName: p.name,
        refundAmount: p.offer > 0 ? p.offer : p.price,
      });
      setIsSuperEditPickerOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || !customer.trim() || !phone.trim() || !productName.trim()) {
      setFormError('Order ID, customer info, and returned product name are required.');
      return;
    }
    setFormError(null);

    const item: ReturnRefund = {
      id: Date.now(),
      orderId: orderId.trim(),
      customer: customer.trim(),
      phone: phone.trim(),
      productName: productName.trim(),
      refundAmount: Math.max(0, refundAmount),
      refundMethod,
      reason: reason.trim() || 'Defect / Size issue',
      status: 'Pending',
    };

    onSaveReturn(item);
    setIsFormOpen(false);
    setOrderId('');
    setCustomer('');
    setPhone('');
    setProductName('');
    setSelectedProduct(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#60A5FA]" />
              <span>রিটার্ন ও রিফান্ড ম্যানেজমেন্ট (Returns & Refunds)</span>
            </h2>
            {/* Unified Hub Switcher */}
            {onNavigateToExchange && (
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs ml-0 sm:ml-2">
                <span className="px-2.5 py-1 rounded-lg font-bold bg-[#2563EB] text-white">
                  রিটার্ন ও রিফান্ড
                </span>
                <button
                  type="button"
                  onClick={onNavigateToExchange}
                  className="px-2.5 py-1 rounded-lg font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-all flex items-center gap-1"
                >
                  <ArrowLeftRight className="w-3 h-3 text-amber-400" />
                  <span>ড্রেস এক্সচেঞ্জ</span>
                </button>
              </div>
            )}
          </div>
        </div>
        <button
          onClick={() => {
            setIsFormOpen(!isFormOpen);
            setIsProductPickerOpen(false);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন রিটার্ন এন্ট্রি (+ প্রোডাক্ট সিলেক্ট)</span>
        </button>
      </div>

      {isFormOpen && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <div>
              <h3 className="font-bold text-[var(--admin-text)] text-sm">নতুন রিটার্ন বা রিফান্ড রিকোয়েস্ট তৈরি</h3>
              <p className="text-[11px] text-[var(--admin-text)]">প্রোডাক্ট নামের ঘরে ক্লিক করলে স্টোরের সব প্রোডাক্ট প্রদর্শন করবে, সেখান থেকে সিলেক্ট করুন</p>
            </div>
            <button onClick={() => setIsFormOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between">
              <span>{formError}</span>
              <button type="button" onClick={() => setFormError(null)} className="text-rose-300 hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Order ID *</label>
              <input
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="e.g. 98410"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Customer Name *</label>
              <input
                required
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="Customer Full Name"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">মোবাইল নম্বর *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>

            {/* PRODUCT NAME WITH CLICK-TO-SELECT ALL PRODUCTS MODAL/POPUP */}
            <div className="sm:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[var(--admin-text)] font-semibold flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#60A5FA]" />
                  <span>প্রোডাক্ট এর নাম * (এখানে ক্লিক করলে সব প্রোডাক্ট শো করবে)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsProductPickerOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] hover:bg-[#1D4ED8] hover:text-white font-bold text-[11px] transition-colors flex items-center gap-1"
                >
                  <Search className="w-3 h-3" />
                  <span>ক্যাটালগ থেকে প্রোডাক্ট বাছুন ({products.length} টি প্রোডাক্ট)</span>
                </button>
              </div>

              <div
                onClick={() => setIsProductPickerOpen(true)}
                className="w-full p-3 bg-[var(--admin-surface-alt)] border-2 border-dashed border-[var(--admin-border)] hover:border-[#2563EB] rounded-xl text-[var(--admin-text)] cursor-pointer flex items-center justify-between transition-all group"
              >
                {selectedProduct ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedProduct.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                      alt={selectedProduct.name}
                      className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)]"
                    />
                    <div>
                      <div className="font-bold text-[var(--admin-text)] text-xs">{selectedProduct.name}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                        SKU: {selectedProduct.sku} • {selectedProduct.category} • স্টক: {selectedProduct.stock} পিস
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[var(--admin-text)]">
                    <Package className="w-5 h-5 text-[#60A5FA]" />
                    <span className="font-medium text-xs">
                      {productName ? productName : '👉 এখানে ক্লিক করুন — সব প্রোডাক্ট লিস্ট শো করবে এবং আপনি সিলেক্ট করতে পারবেন'}
                    </span>
                  </div>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[11px] font-bold group-hover:bg-[#1D4ED8] group-hover:text-white transition-colors">
                  {selectedProduct ? 'পরিবর্তন করুন' : 'প্রোডাক্ট সিলেক্ট করুন'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">রিফান্ড পরিমাণ (৳) *</label>
              <input
                type="number"
                min={0}
                required
                value={refundAmount}
                onChange={(e) => setRefundAmount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">রিফান্ড মাধ্যম</label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                <option value="bKash">bKash (বিকাশ)</option>
                <option value="Nagad">Nagad (নগদ)</option>
                <option value="Bank">Bank Transfer (ব্যাংক একাউন্ট)</option>
                <option value="Store Credit">Store Credit / ভাউচার ক্রেডিট</option>
              </select>
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">রিটার্ন কারণ ও ত্রুটি নোট</label>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="যেমন: ফ্যাব্রিক ত্রুটি / সাইজ ইস্যু / রিটার্ন"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="col-span-full pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-all shadow-md cursor-pointer"
              >
                রিটার্ন ও রিফান্ড রিকোয়েস্ট তৈরি করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ALL PRODUCTS SELECTION MODAL (POPUP) */}
      {isProductPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-3xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-surface)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#60A5FA]" />
                  <span>সকল প্রোডাক্ট ক্যাটালগ (যেকোনো প্রোডাক্টে ক্লিক করে রিটার্ন সিলেক্ট করুন)</span>
                </h3>
                <p className="text-xs text-[var(--admin-text-muted)]">মোট {products.length} টি প্রোডাক্ট রয়েছে — সার্চ করে বা সরাসরি ক্লিক করুন</p>
              </div>
              <button
                onClick={() => setIsProductPickerOpen(false)}
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="p-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-[#60A5FA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  placeholder="প্রোডাক্টের নাম, SKU বা ক্যাটাগরি দিয়ে সার্চ করুন..."
                  className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto py-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(c)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                      selectedCategoryFilter === c
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Products List Grid */}
            <div className="p-3 overflow-y-auto space-y-2 flex-1">
              {filteredProducts.length === 0 ? (
                <div className="p-12 text-center text-[var(--admin-text-muted)] text-xs">
                  কোনো প্রোডাক্ট পাওয়া যায়নি। অন্য নাম বা SKU দিয়ে খুঁজুন।
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredProducts.map((p) => {
                    const price = p.offer > 0 ? p.offer : p.price;
                    return (
                      <div
                        key={p.id}
                        onClick={() => handleSelectProduct(p)}
                        className="p-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] hover:border-[#2563EB] flex items-center justify-between gap-3 cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={p.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                            alt={p.name}
                            className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[var(--admin-border)] group-hover:scale-105 transition-transform"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--admin-text)] truncate text-xs group-hover:text-[var(--admin-soft-text)]">
                              {p.name}
                            </div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-mono flex items-center gap-1.5 flex-wrap">
                              <span className="text-[var(--admin-soft-text)] font-bold">{p.sku}</span>
                              <span>•</span>
                              <span className="text-[#60A5FA]">{p.category}</span>
                              <span>•</span>
                              <span>স্টক: {p.stock}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-[#36c98b] text-xs">৳{price}</div>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#2563EB] text-white text-[10px] font-bold group-hover:bg-[#1D4ED8]">
                            সিলেক্ট
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex justify-between items-center text-xs text-[var(--admin-text-muted)]">
              <span>প্রোডাক্টে ক্লিক করলে স্বয়ংক্রিয়ভাবে রিটার্ন ফর্মে যুক্ত হবে</span>
              <button
                onClick={() => setIsProductPickerOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Returns Table */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <span className="font-bold text-[var(--admin-text)] text-sm">সকল কাস্টমার রিটার্ন ও রিফান্ড রেকর্ড</span>
            <p className="text-[11px] text-[var(--admin-text-muted)]">প্রোডাক্ট নামের উপর ক্লিক করে সরাসরি প্রোডাক্ট পরিবর্তন বা সুপার এডিট করা যাবে</p>
          </div>
          <span className="text-xs text-[var(--admin-text-muted)]">মোট {returns.length} টি রেকর্ড</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2.5 px-3">Order ID</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Product Name (ক্লিক করে পরিবর্তন)</th>
                <th className="py-2.5 px-3">Refund Amount</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Reason</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {returns.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[var(--admin-text-muted)]">
                    কোনো রিটার্ন বা রিফান্ড রেকর্ড নেই।
                  </td>
                </tr>
              ) : (
                returns.map((r, idx) => (
                  <tr key={`return-${r.id}-${idx}`} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-mono font-bold text-[var(--admin-text)]">#{r.orderId}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[var(--admin-text)]">{r.customer}</div>
                      <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{r.phone}</div>
                    </td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => {
                          setEditingReturn({ ...r });
                          setIsSuperEditPickerOpen(false);
                        }}
                        className="text-left font-semibold text-[var(--admin-soft-text)] hover:text-[#60A5FA] hover:underline flex items-center gap-1.5 cursor-pointer group"
                        title="ক্লিক করে এই প্রোডাক্ট পরিবর্তন করুন"
                      >
                        <Package className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                        <span className="group-hover:translate-x-0.5 transition-transform">{r.productName}</span>
                        <Edit3 className="w-3 h-3 text-[var(--admin-text-muted)] opacity-60 group-hover:opacity-100" />
                      </button>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-[var(--admin-error-text)] tabular-nums">
                      ৳{r.refundAmount}
                    </td>
                    <td className="py-3 px-3 text-[#60A5FA] font-medium">{r.refundMethod}</td>
                    <td className="py-3 px-3 text-[var(--admin-text-muted)] max-w-xs truncate">{r.reason}</td>
                    <td className="py-3 px-3">
                      <select
                        value={r.status}
                        onChange={(e) => onUpdateStatus(r.id, e.target.value as any)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border outline-none cursor-pointer ${
                          r.status === 'Refunded'
                            ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                            : r.status === 'Approved'
                            ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border-[var(--admin-border)]'
                            : r.status === 'Rejected'
                            ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
                            : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border-[var(--admin-border)]'
                        }`}
                      >
                        <option value="Pending">Pending (অপেক্ষমাণ)</option>
                        <option value="Approved">Approved (অনুমোদিত)</option>
                        <option value="Refunded">Refunded (টাকা ফেরত সম্পন্ন)</option>
                        <option value="Rejected">Rejected (বাতিল)</option>
                      </select>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canSuperEdit && (
                          <button
                            onClick={() => {
                              setEditingReturn({ ...r });
                              setIsSuperEditPickerOpen(false);
                            }}
                            className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[#1D4ED8] hover:text-white cursor-pointer"
                            title="সুপার এডিট"
                          >
                            সুপার এডিট
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteReturn(r.id)}
                          className="p-1.5 rounded-lg text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] cursor-pointer"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SUPER EDIT RETURN & PRODUCT SWITCH MODAL */}
      {editingReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl shadow-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="font-bold text-[var(--admin-text)] text-sm">সুপার এডিট: রিটার্ন রেকর্ড (#{editingReturn.orderId})</h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">প্রোডাক্ট পরিবর্তন করুন অথবা রিফান্ডের পরিমাণ ও স্ট্যাটাস আপডেট করুন</p>
              </div>
              <button onClick={() => setEditingReturn(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Product selector trigger inside Super Edit */}
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold flex items-center justify-between">
                  <span>রিটার্নকৃত প্রোডাক্ট</span>
                  <button
                    type="button"
                    onClick={() => setIsSuperEditPickerOpen(!isSuperEditPickerOpen)}
                    className="text-[#60A5FA] font-bold hover:underline"
                  >
                    {isSuperEditPickerOpen ? 'লিস্ট বন্ধ করুন' : 'সকল প্রোডাক্ট থেকে পছন্দ করুন'}
                  </button>
                </label>
                <div
                  onClick={() => setIsSuperEditPickerOpen(true)}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] flex items-center justify-between cursor-pointer"
                >
                  <span className="font-bold text-[var(--admin-text)] text-xs">{editingReturn.productName}</span>
                  <span className="text-[10px] text-[#60A5FA] font-bold">ক্লিক করে পরিবর্তন করুন</span>
                </div>

                {isSuperEditPickerOpen && (
                  <div className="mt-2 p-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl max-h-56 overflow-y-auto space-y-2">
                    <input
                      type="text"
                      value={superEditSearchTerm}
                      onChange={(e) => setSuperEditSearchTerm(e.target.value)}
                      placeholder="খুঁজুন..."
                      className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] text-xs outline-none"
                    />
                    <div className="space-y-1">
                      {superEditFilteredProducts.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => handleSelectProductForEdit(p)}
                          className="p-1.5 rounded-lg hover:bg-[var(--admin-soft-bg)] flex items-center justify-between text-xs cursor-pointer text-[var(--admin-text)]"
                        >
                          <span className="truncate">{p.name} ({p.sku})</span>
                          <span className="text-[#36c98b] font-mono font-bold">৳{p.offer > 0 ? p.offer : p.price}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">কাস্টমার নাম</label>
                  <input
                    value={editingReturn.customer}
                    onChange={(e) => setEditingReturn({ ...editingReturn, customer: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">মোবাইল নম্বর</label>
                  <input
                    value={editingReturn.phone}
                    onChange={(e) => setEditingReturn({ ...editingReturn, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">রিফান্ড অ্যামাউন্ট (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingReturn.refundAmount}
                    onChange={(e) => setEditingReturn({ ...editingReturn, refundAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">রিফান্ড মাধ্যম</label>
                  <select
                    value={editingReturn.refundMethod}
                    onChange={(e) => setEditingReturn({ ...editingReturn, refundMethod: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="bKash">bKash (বিকাশ)</option>
                    <option value="Nagad">Nagad (নগদ)</option>
                    <option value="Bank">Bank Transfer (ব্যাংক একাউন্ট)</option>
                    <option value="Store Credit">Store Credit / ভাউচার</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">স্ট্যাটাস</label>
                  <select
                    value={editingReturn.status}
                    onChange={(e) => setEditingReturn({ ...editingReturn, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Pending">Pending (অপেক্ষমাণ)</option>
                    <option value="Approved">Approved (অনুমোদিত)</option>
                    <option value="Refunded">Refunded (টাকা ফেরত সম্পন্ন)</option>
                    <option value="Rejected">Rejected (বাতিল)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">রিটার্নের কারণ</label>
                  <input
                    value={editingReturn.reason}
                    onChange={(e) => setEditingReturn({ ...editingReturn, reason: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingReturn(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveReturn(editingReturn);
                    setEditingReturn(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  আপডেট সংরক্ষণ করুন
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
