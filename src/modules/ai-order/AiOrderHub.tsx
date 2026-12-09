import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eraser,
  FileCheck2,
  Loader2,
  Plus,
  Printer,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  AiOrderBillingBreakdown,
  AiOrderCustomerCandidate,
  AiOrderDesignCandidate,
  AiOrderExtractionResult,
  AiOrderParsedItem,
  AiOrderSession,
  AiOrderStateBundle,
  Order,
  SystemConfig,
} from '../../types';
import { aiOrderApi } from '../../services/api/aiOrderApi';
import { InvoiceModal } from '../../components/InvoiceModal';
import { formatBdt } from '../custom-dress-production/utils/cdpHelpers';

interface AiOrderHubProps {
  config: SystemConfig;
  userRole: string;
  staffGrantedPermissions?: string[];
  onRefreshServerState?: () => Promise<void> | void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

export const AiOrderHub: React.FC<AiOrderHubProps> = ({
  config,
  onRefreshServerState,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [aiState, setAiState] = useState<AiOrderStateBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [rawInputText, setRawInputText] = useState('');
  const [provider, setProvider] = useState<'gemini' | 'openai' | 'anthropic'>('gemini');

  const [activeSession, setActiveSession] = useState<AiOrderSession | null>(null);
  const [draftExtraction, setDraftExtraction] = useState<AiOrderExtractionResult | null>(null);
  const [customerCandidates, setCustomerCandidates] = useState<AiOrderCustomerCandidate[]>([]);
  const [designCandidates, setDesignCandidates] = useState<AiOrderDesignCandidate[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>(undefined);
  const [allowCreateNewCustomer, setAllowCreateNewCustomer] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);
  const [matching, setMatching] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [billingBusy, setBillingBusy] = useState(false);
  const [printableOrder, setPrintableOrder] = useState<Order | null>(null);

  const loadState = useCallback(async () => {
    setLoading(true);
    try {
      const res = await aiOrderApi.fetchState();
      setAiState(res.state);
      if (res.state.settings?.preferredProvider) {
        setProvider(res.state.settings.preferredProvider);
      }
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to load AI Order workspace.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const computeBilling = (ext: AiOrderExtractionResult | null): AiOrderBillingBreakdown => {
    if (!ext) {
      return {
        subtotal: 0,
        discountAmount: 0,
        deliveryZone: 'dhaka',
        deliveryCharge: Number(config.dhakaFee || 80),
        taxAmount: 0,
        grandTotal: Number(config.dhakaFee || 80),
        advancePaid: 0,
        dueAmount: Number(config.dhakaFee || 80),
      };
    }
    const subtotal = ext.items.reduce((s, it) => s + Math.max(1, it.quantity) * Math.max(0, it.unitPrice), 0);
    const stdFee =
      ext.deliveryZone === 'dhaka'
        ? Number(config.dhakaFee || 80)
        : ext.deliveryZone === 'sub_dhaka'
        ? Number(config.subDhakaFee || 100)
        : Number(config.outsideFee || 150);
    const deliveryCharge =
      ext.deliveryChargeOverride !== null && ext.deliveryChargeOverride !== undefined
        ? Math.max(0, ext.deliveryChargeOverride)
        : stdFee;
    const grandTotal = Math.max(0, subtotal - (ext.discountAmount || 0) + deliveryCharge);
    const dueAmount = Math.max(0, grandTotal - (ext.advancePaid || 0));
    return {
      subtotal,
      discountAmount: ext.discountAmount || 0,
      deliveryZone: ext.deliveryZone,
      deliveryCharge,
      taxAmount: 0,
      grandTotal,
      advancePaid: ext.advancePaid || 0,
      dueAmount,
    };
  };

  const billing = computeBilling(draftExtraction);

  const handleAnalyze = async () => {
    if (!rawInputText.trim()) {
      onNotify?.('warning', 'Paste unstructured customer order message (Bangla, English or Banglish) first.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await aiOrderApi.analyzeText({ rawInputText, preferredProvider: provider });
      setAiState(res.state);
      setActiveSession(res.session);
      setDraftExtraction(JSON.parse(JSON.stringify(res.session.extraction)));
      setCustomerCandidates(res.session.customerCandidates || []);
      setDesignCandidates(res.session.designCandidates || []);
      setSelectedCustomerId(res.session.customerCandidates?.[0]?.customerId);
      onNotify?.('success', `Extracted ${res.session.extraction.items.length} item(s) cleanly. Verify fields before confirmation.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'AI extraction failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleMatchLookup = async () => {
    if (!draftExtraction) return;
    setMatching(true);
    try {
      const res = await aiOrderApi.lookupAndMatch({
        phone: draftExtraction.customerPhone || '',
        customerName: draftExtraction.customerName || '',
        items: draftExtraction.items.map((i) => ({ dressNameOrCode: i.dressNameOrCode })),
      });
      setCustomerCandidates(res.customerCandidates || []);
      setDesignCandidates(res.designCandidates || []);
      onNotify?.('info', `Matched ${res.customerCandidates.length} customer record(s) & ${res.designCandidates.length} dress option(s).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Lookup failed.');
    } finally {
      setMatching(false);
    }
  };

  const handlePrepareEmptyPreview = () => {
    setActiveSession(null);
    setDraftExtraction({
      customerName: '',
      customerPhone: '',
      normalizedPhone: null,
      deliveryAddress: '',
      area: '',
      deliveryZone: 'dhaka',
      orderSource: 'Facebook Page',
      items: [{ dressNameOrCode: '80 ALT', quantity: 1, size: '38', unitPrice: 0 }],
      discountAmount: 0,
      advancePaid: 0,
      deliveryChargeOverride: null,
      deliveryNote: null,
      uncertainFields: [],
      missingFields: [],
      confidenceScore: 100,
      providerUsed: 'Gemini',
      modelUsed: 'manual-preview',
    });
  };

  const handleConfirmOrder = async (generateBillNow = false) => {
    if (!activeSession || !draftExtraction) {
      onNotify?.('warning', 'Run "Analyze Information" first so AI session tracking is recorded.');
      return;
    }
    setConfirming(true);
    try {
      const res = await aiOrderApi.confirmOrder(activeSession.id, {
        extraction: draftExtraction,
        billing,
        selectedCustomerId,
        allowCreateNewCustomer,
        syncToSheetTab: true,
        generateInvoiceNow: false,
        idempotencyKey: `confirm-${activeSession.id}`,
      });
      setAiState(res.state);
      setActiveSession(res.session);
      if (res.order) setPrintableOrder(res.order);
      onNotify?.(
        'success',
        `Order ${res.session.createdOrderNumber} confirmed & synced to Sheet tab "${res.session.createdSheetTab || 'Master'}".`
      );
      await onRefreshServerState?.();

      if (generateBillNow) {
        await handleGenerateBill(res.session);
      }
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to confirm order.');
    } finally {
      setConfirming(false);
    }
  };

  const handleGenerateBill = async (overrideSession?: AiOrderSession) => {
    const sess = overrideSession || activeSession;
    if (!sess) {
      onNotify?.('warning', 'Analyze and confirm an order before generating final bill.');
      return;
    }
    if (!sess.createdCustomDressOrderId) {
      await handleConfirmOrder(true);
      return;
    }
    setBillingBusy(true);
    try {
      const res = await aiOrderApi.generateInvoice(sess.id, {
        billing,
        idempotencyKey: `inv-${sess.id}`,
      });
      setAiState(res.state);
      setActiveSession(res.session);
      if (res.order) setPrintableOrder(res.order);
      onNotify?.('success', `Generated Final Invoice ${res.invoice.invoiceNumber} (Due ${formatBdt(res.invoice.dueAmount)}).`);
      await onRefreshServerState?.();
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Invoice generation failed.');
    } finally {
      setBillingBusy(false);
    }
  };

  const updateItem = (idx: number, patch: Partial<AiOrderParsedItem>) => {
    if (!draftExtraction) return;
    const next = [...draftExtraction.items];
    next[idx] = { ...next[idx], ...patch };
    setDraftExtraction({ ...draftExtraction, items: next });
  };

  const applyDesignCandidate = (cand: AiOrderDesignCandidate) => {
    if (!draftExtraction || draftExtraction.items.length === 0) return;
    updateItem(0, {
      dressNameOrCode: cand.code || cand.name,
      matchedDesignId: cand.source === 'Design Catalog' ? cand.id : undefined,
      matchedSheetTab: cand.sheetTabTitle,
      unitPrice: cand.sellingPrice > 0 ? cand.sellingPrice : draftExtraction.items[0].unitPrice,
    });
    onNotify?.('info', `Applied design "${cand.name}" (${formatBdt(cand.sellingPrice)}).`);
  };

  const handleClear = () => {
    setRawInputText('');
    setActiveSession(null);
    setDraftExtraction(null);
    setCustomerCandidates([]);
    setDesignCandidates([]);
    setSelectedCustomerId(undefined);
  };

  if (loading && !aiState) {
    return (
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-12 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#0F2342] dark:text-[#60A5FA]" />
        <div className="text-xs text-[var(--admin-text-muted)]">Loading ALVINA AI Order Studio...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Provider Bar */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
            <span>{isBn ? 'এআই অর্ডার (AI Order & Automatic Billing)' : 'ALVINA AI Order & Automatic Billing'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'বাংলা, ইংরেজি বা বাংলিশ কাস্টমার মেসেজ পেস্ট করুন — কাস্টমার, ড্রেস কোড, শিট ট্যাব এবং বিল অটোমেটিক তৈরি হবে'
              : 'Paste raw Bangla, English, or Banglish inbox messages to extract orders, match customers & dress codes, sync Sheet Management, and issue bills'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <Cpu className="w-3.5 h-3.5 text-[#0F2342] dark:text-[#60A5FA]" />
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as any)}
              className="bg-transparent font-bold text-[var(--admin-text)] outline-none"
            >
              {(aiState?.availableProviders || [{ id: 'gemini', label: 'Gemini AI (Primary)', active: true }]).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} {p.active ? '' : '(Not Configured)'}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sheet_management')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold cursor-pointer"
          >
            Sheet Management
          </button>
          <button
            type="button"
            onClick={() => onNavigate('all_orders')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold cursor-pointer"
          >
            All Orders
          </button>
        </div>
      </div>

      {/* Input Box + Required Action Buttons */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
        <textarea
          rows={5}
          value={rawInputText}
          onChange={(e) => setRawInputText(e.target.value)}
          placeholder={`Example:\nName: Nusrat Jahan\nPhone: 01712345678\nAddress: House 12, Road 4, Dhanmondi, Dhaka\nDress: 80 ALT size 40 (2 pcs), Advance 500 tk bKash\nDelivery: Urgently Friday`}
          className="w-full p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-sm text-[var(--admin-text)] outline-none focus:border-[#0F2342]"
        />

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={analyzing}
            onClick={handleAnalyze}
            className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Analyze Information
          </button>

          <button
            type="button"
            disabled={!draftExtraction || matching}
            onClick={handleMatchLookup}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-[var(--admin-text)] flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Find Customer
          </button>

          <button
            type="button"
            disabled={!draftExtraction || matching}
            onClick={handleMatchLookup}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-[var(--admin-text)] flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            Match Dress Code
          </button>

          <button
            type="button"
            onClick={handlePrepareEmptyPreview}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] font-bold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Prepare Order
          </button>

          <button
            type="button"
            disabled={!activeSession || billingBusy}
            onClick={() => handleGenerateBill()}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white keep-white font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            Generate Bill
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="ml-auto px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            Clear Input
          </button>
        </div>
      </div>

      {/* Extraction Preview + Customer Lookup + Design Match + Automatic Billing */}
      {draftExtraction && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Left 2 Columns: Editable Order Preview */}
          <div className="xl:col-span-2 space-y-5">
            {(draftExtraction.missingFields.length > 0 || draftExtraction.uncertainFields.length > 0) && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Human Verification Required Before Saving</div>
                  {draftExtraction.missingFields.length > 0 && (
                    <div>Missing fields: {draftExtraction.missingFields.join(', ')}</div>
                  )}
                  {draftExtraction.uncertainFields.length > 0 && (
                    <div>Uncertain fields: {draftExtraction.uncertainFields.join(', ')}</div>
                  )}
                </div>
              </div>
            )}

            <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Editable Extracted Order Details</h3>
                {activeSession && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0F2342]/10 text-[#0F2342] dark:text-[#60A5FA] font-bold">
                    {activeSession.status}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Customer Name *</label>
                  <input
                    type="text"
                    value={draftExtraction.customerName || ''}
                    onChange={(e) => setDraftExtraction({ ...draftExtraction, customerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone Number *</label>
                  <input
                    type="text"
                    value={draftExtraction.customerPhone || ''}
                    onChange={(e) => setDraftExtraction({ ...draftExtraction, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Order Source</label>
                  <select
                    value={draftExtraction.orderSource}
                    onChange={(e) => setDraftExtraction({ ...draftExtraction, orderSource: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Facebook Page">Facebook Page</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Website">Website</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Full Delivery Address *</label>
                  <input
                    type="text"
                    value={draftExtraction.deliveryAddress || ''}
                    onChange={(e) => setDraftExtraction({ ...draftExtraction, deliveryAddress: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Delivery Zone</label>
                  <select
                    value={draftExtraction.deliveryZone}
                    onChange={(e) => setDraftExtraction({ ...draftExtraction, deliveryZone: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="dhaka">Inside Dhaka (৳{config.dhakaFee || 80})</option>
                    <option value="sub_dhaka">Sub-Dhaka (৳{config.subDhakaFee || 100})</option>
                    <option value="outside">Outside Dhaka (৳{config.outsideFee || 150})</option>
                  </select>
                </div>
              </div>

              {/* Order Line Items */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--admin-text)]">Order Dress Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftExtraction({
                        ...draftExtraction,
                        items: [
                          ...draftExtraction.items,
                          { dressNameOrCode: '', quantity: 1, size: '38', unitPrice: 0 },
                        ],
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>

                {draftExtraction.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] items-center"
                  >
                    <div className="col-span-4">
                      <input
                        type="text"
                        value={item.dressNameOrCode}
                        onChange={(e) => updateItem(idx, { dressNameOrCode: e.target.value })}
                        placeholder="Dress code / Name"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={item.size}
                        onChange={(e) => updateItem(idx, { size: e.target.value })}
                        placeholder="Size"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, { quantity: Math.max(1, Number(e.target.value)) })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono tabular-nums"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) => updateItem(idx, { unitPrice: Math.max(0, Number(e.target.value)) })}
                        placeholder="Unit ৳"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono tabular-nums"
                      />
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDraftExtraction({
                            ...draftExtraction,
                            items: draftExtraction.items.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Customer Lookup Candidates */}
              {customerCandidates.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Matched Existing CRM / Address Records
                  </div>
                  {customerCandidates.map((c, idx) => (
                    <div
                      key={`${c.normalizedPhone}-${idx}`}
                      className="p-2.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[var(--admin-text)]">
                          {c.name} · <span className="font-mono">{c.phone}</span>
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{c.address}</div>
                        {c.nameMismatchWarning && (
                          <div className="text-[11px] text-amber-600 font-semibold">
                            Name differs from message ("{draftExtraction.customerName}") — choose intentionally before linking.
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCustomerId(c.customerId);
                          setAllowCreateNewCustomer(false);
                          setDraftExtraction({
                            ...draftExtraction,
                            customerName: c.name,
                            deliveryAddress: c.address || draftExtraction.deliveryAddress,
                            deliveryZone: c.deliveryZone,
                          });
                        }}
                        className="px-3 py-1 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                      >
                        Reuse Address
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Design Match Suggestions */}
              {designCandidates.length > 0 && (
                <div className="space-y-2">
                  <div className="font-bold text-[var(--admin-text)]">Matched ALVINA Dress Designs & Sheet Tabs</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {designCandidates.slice(0, 4).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => applyDesignCandidate(d)}
                        className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--admin-text)] truncate">{d.name}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">
                            {d.source} · Code: {d.code}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-[#0F2342] dark:text-[#60A5FA] shrink-0">
                          {d.sellingPrice > 0 ? formatBdt(d.sellingPrice) : 'Tab'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Automatic Billing Calculator & Confirmation */}
          <div className="space-y-5">
            <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                Automatic Billing Breakdown
              </h3>

              <div className="space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-[var(--admin-text-muted)]">Subtotal</span>
                  <span className="font-mono font-bold tabular-nums">{formatBdt(billing.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--admin-text-muted)]">Discount (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={draftExtraction.discountAmount}
                    onChange={(e) =>
                      setDraftExtraction({ ...draftExtraction, discountAmount: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-24 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-right font-mono tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--admin-text-muted)]">Delivery Charge (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={billing.deliveryCharge}
                    onChange={(e) =>
                      setDraftExtraction({
                        ...draftExtraction,
                        deliveryChargeOverride: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-24 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-right font-mono tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--admin-text-muted)]">Advance Paid (৳)</span>
                  <input
                    type="number"
                    min={0}
                    value={draftExtraction.advancePaid}
                    onChange={(e) =>
                      setDraftExtraction({ ...draftExtraction, advancePaid: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-24 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-right font-mono tabular-nums"
                  />
                </div>

                <div className="pt-3 border-t border-[var(--admin-border)] space-y-1.5">
                  <div className="flex justify-between text-sm font-bold text-[var(--admin-text)]">
                    <span>Grand Total</span>
                    <span className="font-mono tabular-nums">{formatBdt(billing.grandTotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-rose-600 dark:text-rose-400">
                    <span>Payable Due</span>
                    <span className="font-mono tabular-nums">{formatBdt(billing.dueAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  disabled={confirming || !activeSession || activeSession.status !== 'Analyzed'}
                  onClick={() => handleConfirmOrder(false)}
                  className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  {confirming ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {activeSession?.createdOrderNumber
                    ? `Confirmed: ${activeSession.createdOrderNumber}`
                    : 'Confirm Order & Sync Sheet'}
                </button>

                <button
                  type="button"
                  disabled={billingBusy || confirming || !activeSession || Boolean(activeSession.createdInvoiceId)}
                  onClick={() => handleGenerateBill()}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white keep-white font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Receipt className="w-4 h-4" />
                  {activeSession?.createdInvoiceNumber
                    ? `Billed: ${activeSession.createdInvoiceNumber}`
                    : 'Generate Final Invoice'}
                </button>

                {printableOrder && (
                  <button
                    type="button"
                    onClick={() => setPrintableOrder({ ...printableOrder })}
                    className="w-full py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Print Customer Invoice
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Session History & Billing Audit Trail */}
      {aiState && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)]">
              Recent AI Order Sessions ({aiState.sessions.length})
            </div>
            <div className="divide-y divide-[var(--admin-border)] max-h-72 overflow-y-auto text-xs">
              {aiState.sessions.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">No AI order sessions yet.</div>
              ) : (
                aiState.sessions.slice(0, 12).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveSession(s);
                      setDraftExtraction(JSON.parse(JSON.stringify(s.extraction)));
                      setCustomerCandidates(s.customerCandidates);
                      setDesignCandidates(s.designCandidates);
                      setRawInputText(s.rawInputText);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-[var(--admin-soft-bg)] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--admin-text)] truncate">
                        {s.extraction.customerName || 'Unknown'} · {s.extraction.customerPhone || 'No Phone'}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                        {s.createdOrderNumber || 'Draft'} · {s.createdInvoiceNumber || s.status}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums shrink-0">
                      {formatBdt(s.billing.grandTotal)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)]">
              AI Order & Billing Audit Trail ({aiState.auditLogs.length})
            </div>
            <div className="divide-y divide-[var(--admin-border)] max-h-72 overflow-y-auto text-xs">
              {aiState.auditLogs.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">No AI billing audit records yet.</div>
              ) : (
                aiState.auditLogs.slice(0, 15).map((log) => (
                  <div key={log.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-[#0F2342] dark:text-[#60A5FA] mr-1.5">[{log.action}]</span>
                      <span className="text-[var(--admin-text)]">{log.details}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--admin-text-muted)] shrink-0">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {printableOrder && (
        <InvoiceModal
          order={printableOrder}
          config={config}
          initialFormat="a4invoice"
          lang={lang}
          onClose={() => setPrintableOrder(null)}
        />
      )}
    </div>
  );
};
