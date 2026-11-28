import React, { useState, useEffect } from 'react';
import { StockAuditRecord, PriceChangeRecord, Product } from '../types';
import { ClipboardCheck, History, Plus, X, ArrowUpRight, ArrowDownRight, Check } from 'lucide-react';

interface StockAuditViewProps {
  products: Product[];
  audits: StockAuditRecord[];
  priceHistory: PriceChangeRecord[];
  onSaveAudit: (rec: StockAuditRecord) => void;
  onSavePriceChange: (rec: PriceChangeRecord) => void;
  onSyncProductStock?: (productId: number, physicalStock: number, auditId: number) => void;
  initialTab?: 'stockAudit' | 'priceHistory';
  lang?: 'en' | 'bn';
}

export const StockAuditView: React.FC<StockAuditViewProps> = ({
  products,
  audits,
  priceHistory,
  onSaveAudit,
  onSavePriceChange,
  onSyncProductStock,
  initialTab = 'stockAudit',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<'stockAudit' | 'priceHistory'>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [isAuditModal, setIsAuditModal] = useState(false);
  const [isPriceModal, setIsPriceModal] = useState(false);

  // Stock Audit Form State
  const [auditProdName, setAuditProdName] = useState(products[0]?.name || '');
  const [physicalCount, setPhysicalCount] = useState<number>(products[0]?.stock ?? 0);
  const [auditNotes, setAuditNotes] = useState('');

  // Price Change Form State
  const [priceProdId, setPriceProdId] = useState<number>(products[0]?.id || 0);
  const [newPrice, setNewPrice] = useState<number>(products[0]?.price || 0);
  const [priceReason, setPriceReason] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAuditModal(false);
        setIsPriceModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAuditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.name === auditProdName) || products[0];
    if (!prod) return;
    const diff = physicalCount - prod.stock;
    const rec: StockAuditRecord = {
      id: Date.now(),
      date: new Date().toISOString().slice(0, 10),
      productName: prod.name,
      systemStock: prod.stock,
      physicalStock: physicalCount,
      difference: diff,
      auditor: 'Inventory & Stock Manager',
      status: diff === 0 ? 'Balanced' : 'Discrepancy',
      notes: auditNotes.trim() || undefined,
    };
    onSaveAudit(rec);
    setIsAuditModal(false);
    setAuditNotes('');
  };

  const handlePriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === priceProdId) || products[0];
    if (!prod) return;
    const rec: PriceChangeRecord = {
      id: Date.now(),
      productId: prod.id,
      productName: prod.name,
      oldPrice: prod.price,
      newPrice,
      changeDate: new Date().toISOString().slice(0, 10),
      changedBy: 'Admin Manager',
      reason: priceReason.trim() || 'Price adjustment',
    };
    onSavePriceChange(rec);
    setIsPriceModal(false);
    setPriceReason('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {tab === 'stockAudit' ? (
              <ClipboardCheck className="w-5 h-5 text-[#2563EB]" />
            ) : (
              <History className="w-5 h-5 text-[#2563EB]" />
            )}
            <span>
              {tab === 'stockAudit'
                ? isBn ? 'স্টক অডিট ও ইনভেন্টরি যাচাই' : 'Stock Audit & Verification'
                : isBn ? 'মূল্য পরিবর্তনের ইতিহাস' : 'Price Change History'}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'ফিজিক্যাল স্টক বনাম সিস্টেম স্টক যাচাই এবং মূল্য পরিবর্তনের লগ'
              : 'Compare physical stock against system stock and track product pricing changes'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setTab('stockAudit')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'stockAudit'
                  ? 'bg-[#0F2342] text-white'
                  : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'স্টক অডিট' : 'Stock Audit'}
            </button>
            <button
              type="button"
              onClick={() => setTab('priceHistory')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'priceHistory'
                  ? 'bg-[#0F2342] text-white'
                  : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'মূল্য লগ' : 'Price History'}
            </button>
          </div>

          {tab === 'stockAudit' ? (
            <button
              type="button"
              onClick={() => setIsAuditModal(!isAuditModal)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0F2342] text-white hover:bg-[#173461] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'স্টক গণনা এন্ট্রি' : 'New Stock Count'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsPriceModal(!isPriceModal)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0F2342] text-white hover:bg-[#173461] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'মূল্য পরিবর্তন লগ' : 'Log Price Change'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Audit Modal */}
      {isAuditModal && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">
              {isBn ? 'ফিজিক্যাল কাউন্ট অডিট এন্ট্রি' : 'Physical Count Stock Audit'}
            </h3>
            <button type="button" onClick={() => setIsAuditModal(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleAuditSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পণ্য নির্বাচন' : 'Select Product'}</label>
              <select
                value={auditProdName}
                onChange={(e) => setAuditProdName(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({isBn ? 'সিস্টেম' : 'System'}: {p.stock})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'হাতে পাওয়া স্টক' : 'Physical Count'}</label>
              <input
                type="number"
                min={0}
                required
                value={physicalCount}
                onChange={(e) => setPhysicalCount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'অডিট নোট / কারণ' : 'Audit Note / Reason'}</label>
              <input
                value={auditNotes}
                onChange={(e) => setAuditNotes(e.target.value)}
                placeholder={isBn ? 'যেমন: ডিসপ্লেতে একটি পিস রাখা হয়েছে' : 'e.g., 1 piece placed on showroom display'}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="col-span-full pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white hover:bg-[#173461] cursor-pointer"
              >
                {isBn ? 'অডিট রেকর্ড সেভ করুন' : 'Save Audit Record'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Price Modal */}
      {isPriceModal && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">
              {isBn ? 'নতুন দাম পরিবর্তন হিস্ট্রি' : 'Log Product Price Change'}
            </h3>
            <button type="button" onClick={() => setIsPriceModal(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handlePriceSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পণ্য নির্বাচন' : 'Select Product'}</label>
              <select
                value={priceProdId}
                onChange={(e) => setPriceProdId(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({isBn ? 'বর্তমান' : 'Current'}: ৳{p.price})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'নতুন মূল্য (৳) *' : 'New Price (৳) *'}</label>
              <input
                type="number"
                min={0}
                required
                value={newPrice}
                onChange={(e) => setNewPrice(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পরিবর্তনের কারণ' : 'Reason for Change'}</label>
              <input
                value={priceReason}
                onChange={(e) => setPriceReason(e.target.value)}
                placeholder={isBn ? 'যেমন: ফ্যাব্রিক কাঁচামাল খরচ বৃদ্ধি' : 'e.g., Fabric cost revision or seasonal promotion'}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="col-span-full pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white hover:bg-[#173461] cursor-pointer"
              >
                {isBn ? 'মূল্য পরিবর্তন নিশ্চিত করুন' : 'Confirm Price Change'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tables based on active tab */}
      {tab === 'stockAudit' ? (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">System Stock</th>
                  <th className="py-2.5 px-3">Physical Count</th>
                  <th className="py-2.5 px-3">Difference</th>
                  <th className="py-2.5 px-3">Auditor</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {audits.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'এখনো কোনো স্টক অডিট রেকর্ড নেই।' : 'No stock audit records found.'}
                    </td>
                  </tr>
                ) : (
                  audits.map((a) => {
                    const matchedProd = products.find((p) => p.name === a.productName);
                    return (
                      <tr key={a.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{a.date}</td>
                        <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">{a.productName}</td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[var(--admin-text)]">{a.systemStock} pcs</td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[var(--admin-text)]">{a.physicalStock} pcs</td>
                        <td className="py-3 px-3 font-mono font-bold tabular-nums">
                          {a.difference === 0 ? (
                            <span className="text-[#36c98b]">0 (Match)</span>
                          ) : (
                            <span className="text-[var(--admin-error-text)]">
                              {a.difference > 0 ? `+${a.difference}` : a.difference}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[var(--admin-text)]">{a.auditor}</td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                a.status === 'Balanced' || a.status === 'Adjusted'
                                  ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                                  : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)]'
                              }`}
                            >
                              {a.status}
                            </span>
                            {a.status === 'Discrepancy' && matchedProd && onSyncProductStock && (
                              <button
                                type="button"
                                onClick={() => onSyncProductStock(matchedProd.id, a.physicalStock, a.id)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2563EB]/20 text-[var(--admin-soft-text)] border border-[#2563EB]/40 hover:bg-[#173461]/30 text-[10px] font-semibold cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>{isBn ? 'সিঙ্ক স্টক' : 'Sync'}</span>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[var(--admin-text-muted)] max-w-xs truncate">{a.notes || '—'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">Old Price (৳)</th>
                  <th className="py-2.5 px-3">New Price (৳)</th>
                  <th className="py-2.5 px-3">Delta</th>
                  <th className="py-2.5 px-3">Changed By</th>
                  <th className="py-2.5 px-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {priceHistory.map((ph) => {
                  const delta = ph.newPrice - ph.oldPrice;
                  return (
                    <tr key={ph.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{ph.changeDate}</td>
                      <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">{ph.productName}</td>
                      <td className="py-3 px-3 font-mono line-through text-[var(--admin-text-muted)] tabular-nums">
                        ৳{ph.oldPrice}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#2563EB] tabular-nums">
                        ৳{ph.newPrice}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold tabular-nums">
                        {delta > 0 ? (
                          <span className="text-[#36c98b] inline-flex items-center">
                            <ArrowUpRight className="w-3.5 h-3.5" /> +৳{delta}
                          </span>
                        ) : (
                          <span className="text-[var(--admin-error-text)] inline-flex items-center">
                            <ArrowDownRight className="w-3.5 h-3.5" /> -৳{Math.abs(delta)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[var(--admin-text)]">{ph.changedBy}</td>
                      <td className="py-3 px-3 text-[var(--admin-text-muted)] max-w-xs truncate">{ph.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
