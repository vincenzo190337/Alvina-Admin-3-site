import React, { useState, useEffect } from 'react';
import { Order, SystemConfig } from '../types';
import {
  X,
  Printer,
  Copy,
  Check,
  Receipt,
  Tag,
  FileText,
  Languages,
  Package,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface InvoiceModalProps {
  order: Order | null;
  orders?: Order[];
  config: SystemConfig;
  onClose: () => void;
  initialFormat?: PrintFormat;
  lang?: 'en' | 'bn';
}

export type PrintFormat = 'sticker80mm' | 'sticker4x6' | 'roll2inch' | 'thermal' | 'a4invoice' | 'packingSlip' | 'a5slip' | 'custom';

function mapConfigFormat(defaultFormat?: string): PrintFormat {
  if (defaultFormat === 'A4') return 'a4invoice';
  if (defaultFormat === 'thermal') return 'thermal';
  if (defaultFormat === 'sticker') return 'sticker4x6';
  if (defaultFormat === 'custom') return 'custom';
  if (defaultFormat === 'stickerOnly' || defaultFormat === '80mm') return 'sticker80mm';
  return 'sticker80mm';
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  order,
  orders,
  config,
  onClose,
  initialFormat,
  lang = 'en',
}) => {
  const printCfg = config.printSettings;
  const batchOrders = orders && orders.length > 0 ? orders : order ? [order] : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const currentOrder = batchOrders[activeIndex] || order || null;
  const [format, setFormat] = useState<PrintFormat>(() => initialFormat || mapConfigFormat(printCfg?.defaultFormat));
  const [invoiceLang, setInvoiceLang] = useState<'en' | 'bn'>(lang);
  const [copied, setCopied] = useState(false);

  const showLogo = printCfg?.showLogo ?? true;
  const showBarcode = printCfg?.showBarcode ?? true;
  const showFooter = printCfg?.showFooter ?? true;
  const headerNote = printCfg?.headerNote || 'Exclusive Boutique & Fashion House';
  const footerNote = printCfg?.footerNote || 'Please check parcel in front of delivery person. Thank you!';
  const customWidthMm = printCfg?.customWidthMm || 80;
  const customHeightMm = printCfg?.customHeightMm || 120;

  useEffect(() => {
    setActiveIndex(0);
  }, [order?.id, orders?.length]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (!currentOrder) return null;
  const activeOrder = currentOrder;

  const handlePrint = () => {
    sounds.playBeep();
    window.print();
  };

  const isEn = invoiceLang === 'en';

  const formattedDate = new Intl.DateTimeFormat(isEn ? 'en-US' : 'bn-BD', {
    day: 'numeric',
    month: isEn ? 'short' : 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(new Date(activeOrder.date));

  const handleCopyMemoText = () => {
    const itemsText = activeOrder.items
      .map((i) => `• ${i.name} (x${i.qty})${i.size ? ` [Size: ${i.size}]` : ''} - ৳${i.price * i.qty}`)
      .join('\n');

    const memoText =
      `ALVINA COMMERCE - Invoice #${activeOrder.id}\n` +
      `Date: ${formattedDate}\n` +
      `------------------------------------\n` +
      `Customer: ${activeOrder.customer}\n` +
      `Phone: ${activeOrder.phone}\n` +
      `Address: ${activeOrder.address}\n` +
      `Courier: ${activeOrder.courierService || 'Steadfast Courier'}\n` +
      `------------------------------------\n` +
      `Items:\n${itemsText}\n` +
      `------------------------------------\n` +
      `Subtotal: ৳${activeOrder.subtotal}\n` +
      `Delivery Fee: ৳${activeOrder.charge}\n` +
      (activeOrder.discount ? `Discount: -৳${activeOrder.discount}\n` : '') +
      `Total: ৳${activeOrder.total}\n` +
      (activeOrder.advance ? `Advance Paid: ৳${activeOrder.advance}\n` : '') +
      `Cash on Delivery (Due COD): ৳${activeOrder.due}\n` +
      `------------------------------------\n` +
      `Hotline: ${config.whatsapp}`;

    navigator.clipboard.writeText(memoText);
    sounds.playCashRegister();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const courierName = activeOrder.courierService || config.defaultCourier || 'Steadfast Courier';
  const consignmentId = activeOrder.courierConsignmentId || `CN-${activeOrder.id}-892`;

  const formatDimensionsBadge: Record<PrintFormat, string> = {
    sticker80mm: '80mm × Continuous Thermal Sticker',
    sticker4x6: '4 × 6 in (101.6 × 152.4mm) Parcel Label',
    roll2inch: '58mm (2 inch) Mini Thermal Roll',
    thermal: '80mm POS Receipt Slip',
    a4invoice: 'A4 Full Page (210 × 297mm)',
    packingSlip: 'A4 Warehouse Packing Slip (210 × 297mm)',
    a5slip: 'A5 Half-Sheet (148 × 210mm)',
    custom: `Custom (${customWidthMm} × ${customHeightMm}mm)`,
  };

  return (
    <div
      onClick={onClose}
      className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      {/* Consistent outer modal dimensions (§9.3 — never shrinks or grows on paper format switch) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl h-[88vh] flex flex-col bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden my-auto"
      >
        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print shrink-0 p-3 sm:p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#0F2342]/10 dark:bg-[#3B82F6]/20 flex items-center justify-center text-[#0F2342] dark:text-[#60A5FA]">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5 flex-wrap">
                <span>{isEn ? '80mm Sticker & Invoice Print' : '৮০মিমি স্টিকার ও ইনভয়েস প্রিন্ট'}</span>
                <span className="text-[11px] font-mono text-[#0F2342] dark:text-[#60A5FA]">#{activeOrder.id}</span>
                {batchOrders.length > 1 && (
                  <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-mono">
                    {activeIndex + 1}/{batchOrders.length} Selected
                  </span>
                )}
              </div>
              {batchOrders.length > 1 ? (
                <div className="flex items-center gap-1 mt-1 flex-wrap">
                  {batchOrders.map((bo, idx) => (
                    <button
                      key={bo.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer border ${
                        idx === activeIndex
                          ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                          : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]'
                      }`}
                    >
                      #{bo.id}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[10px] text-[var(--admin-text-muted)]">
                  {isEn
                    ? 'Thermal 80mm sticker tape, 4x6 parcel label, POS slip & A4 formats'
                    : '৮০মিমি স্টিকার টেপ, ৪×৬ পার্সেল স্টিকার ও A4 ইনভয়েস প্রিন্ট'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInvoiceLang(isEn ? 'bn' : 'en')}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[#0F2342] dark:text-[#93C5FD] border border-[var(--admin-border)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{isEn ? 'EN' : 'বাংলা'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyMemoText}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (isEn ? 'Copied' : 'কপি হয়েছে') : (isEn ? 'Copy' : 'কপি')}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isEn ? 'Print' : 'প্রিন্ট'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Paper Size Format Selector Tabs */}
        <div className="no-print shrink-0 px-4 py-2 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] flex flex-wrap items-center justify-center gap-1.5 text-xs">
          {(
            [
              { id: 'sticker80mm', label: isEn ? '80mm Sticker Tape' : '৮০মিমি স্টিকার টেপ', icon: Tag },
              { id: 'sticker4x6', label: '4x6" Sticker', icon: Tag },
              { id: 'roll2inch', label: '58mm Roll', icon: Receipt },
              { id: 'thermal', label: '80mm POS Slip', icon: Receipt },
              { id: 'a4invoice', label: 'A4 Invoice', icon: FileText },
              { id: 'packingSlip', label: isEn ? 'Packing Slip' : 'প্যাকিং স্লিপ', icon: Package },
              { id: 'a5slip', label: 'A5 Slip', icon: FileText },
              { id: 'custom', label: `${customWidthMm}×${customHeightMm}mm`, icon: Tag },
            ] as { id: PrintFormat; label: string; icon: React.ComponentType<any> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = format === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFormat(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F2342] text-white keep-white'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Fixed-frame Printable Preview Container (§9.3: Only inner .printable-slip-preview changes size) */}
        <div className="flex-1 p-4 sm:p-6 bg-[var(--admin-surface-alt)] flex flex-col items-center overflow-y-auto">
          <div className="no-print mb-3 px-3 py-1 rounded-full bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-mono font-bold text-[var(--admin-text-muted)]">
            Print Paper Size: <span className="text-[var(--admin-text)]">{formatDimensionsBadge[format]}</span>
          </div>

          <div className="printable-slip-preview flex justify-center w-full">
            {/* FORMAT 0: 80MM THERMAL STICKER TAPE */}
            {format === 'sticker80mm' && (
              <div
                id="printable-memo"
                style={{ width: '80mm', maxWidth: '100%' }}
                className="printable-slip-container bg-white text-black p-3 rounded-lg font-sans text-[11px] select-none border-2 border-black"
              >
                <div className="flex items-center justify-between pb-1.5 border-b-2 border-black">
                  <div>
                    {showLogo && <div className="font-black text-sm uppercase tracking-tight">{config.storeName || 'ALVINA'}</div>}
                    <div className="text-[9px] font-bold uppercase text-gray-700">{courierName}</div>
                  </div>
                  <div className="text-right">
                    <div className="px-2 py-0.5 bg-black text-white font-mono font-black text-[11px] rounded">
                      #{activeOrder.id}
                    </div>
                    <div className="text-[8.5px] font-mono text-gray-600 mt-0.5">{activeOrder.invoiceNo || `INV-${activeOrder.id}`}</div>
                  </div>
                </div>

                {showBarcode && (
                  <div className="py-1.5 border-b border-black text-center bg-gray-50">
                    <div className="font-mono font-bold tracking-widest text-sm leading-none">
                      |||| ||| || |||| || ||| ||||
                    </div>
                    <div className="font-mono font-bold text-[10px] mt-0.5">*{consignmentId}*</div>
                  </div>
                )}

                <div className="py-2 border-b border-black space-y-0.5">
                  <div className="flex justify-between text-[9px] font-bold uppercase text-gray-600">
                    <span>{isEn ? 'RECIPIENT' : 'প্রাপক'}</span>
                    <span>{activeOrder.area || 'DHAKA'}</span>
                  </div>
                  <div className="font-black text-sm leading-tight">{activeOrder.customer}</div>
                  <div className="font-mono font-black text-xs bg-black text-white px-1.5 py-0.5 inline-block rounded">
                    {activeOrder.phone}
                  </div>
                  <div className="text-[10.5px] font-medium leading-snug pt-0.5">{activeOrder.address}</div>
                </div>

                <div className="my-2 p-2 bg-yellow-100 border-2 border-black rounded text-center print-highlight-box">
                  <div className="text-[9px] font-black uppercase">
                    {isEn ? 'CASH ON DELIVERY' : 'ক্যাশ অন ডেলিভারি'}
                  </div>
                  <div className="text-2xl font-black font-mono tabular-nums leading-tight">
                    ৳{activeOrder.due}
                  </div>
                </div>

                <div className="py-1.5 border-b border-dashed border-black text-[10px] space-y-0.5">
                  {activeOrder.items.map((i, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span className="truncate max-w-[215px]">
                        • {i.name} {i.size ? `[${i.size}]` : ''}
                      </span>
                      <span className="font-mono font-bold">×{i.qty}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-1.5 flex items-center justify-between text-[9px] text-gray-700">
                  <span>{config.whatsapp}</span>
                  <span>{formattedDate}</span>
                </div>
              </div>
            )}

            {/* FORMAT 1: 4x6 INCH THERMAL PARCEL STICKER */}
            {format === 'sticker4x6' && (
              <div
                id="printable-memo"
                style={{ width: '101.6mm', minHeight: '152.4mm', maxWidth: '100%' }}
                className="printable-slip-container bg-white text-black p-4 rounded-xl font-sans text-xs select-none border-2 border-black flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center pb-2 border-b-2 border-black">
                    <div>
                      <div className="font-black text-base tracking-tight uppercase">
                        {courierName}
                      </div>
                      <div className="text-[10px] font-bold text-gray-700">
                        EXPRESS COURIER DELIVERY
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="inline-block px-2 py-0.5 bg-black text-white font-mono font-black text-xs rounded">
                        ORDER #{activeOrder.id}
                      </div>
                      <div className="text-[9px] text-gray-600 font-mono mt-0.5">{formattedDate}</div>
                    </div>
                  </div>

                  {showBarcode && (
                    <div className="py-2 border-b-2 border-black text-center bg-gray-50">
                      <div className="font-mono font-bold tracking-widest text-lg leading-none">
                        ||||| | |||| || ||||| | || ||||| ||| |
                      </div>
                      <div className="font-mono font-bold text-[11px] mt-1 tracking-wider">
                        *{consignmentId}*
                      </div>
                    </div>
                  )}

                  <div className="py-3 border-b-2 border-black space-y-1">
                    <div className="text-[10px] uppercase font-black text-gray-600 flex items-center justify-between">
                      <span>{isEn ? 'DELIVER TO / RECIPIENT:' : 'প্রাপক (RECIPIENT):'}</span>
                      <span className="font-mono text-black font-bold uppercase">{activeOrder.area || 'DHAKA'}</span>
                    </div>
                    <div className="font-black text-base text-black leading-tight">
                      {activeOrder.customer}
                    </div>
                    <div className="font-mono font-black text-lg tracking-wider bg-black text-white px-2 py-0.5 inline-block rounded">
                      {activeOrder.phone}
                    </div>
                    <div className="text-xs font-semibold text-gray-900 leading-snug pt-1">
                      <span className="font-bold">{isEn ? 'Address:' : 'ঠিকানা:'}</span> {activeOrder.address}
                    </div>
                    {activeOrder.shippingNote && (
                      <div className="text-[10px] font-bold text-red-700 bg-red-100 p-1 rounded border border-red-300">
                        {isEn ? 'Delivery Note:' : 'ডেলিভারি নির্দেশ:'} {activeOrder.shippingNote}
                      </div>
                    )}
                  </div>

                  <div className="my-2.5 p-3 bg-yellow-100 border-4 border-black rounded-lg text-center print-highlight-box">
                    <div className="text-[11px] font-black uppercase tracking-wider text-black">
                      {isEn ? 'CASH ON DELIVERY (DUE COD COLLECTION)' : 'ক্যাশ অন ডেলিভারি (DUE COD)'}
                    </div>
                    <div className="text-3xl font-black tabular-nums text-black leading-none mt-1">
                      ৳ {activeOrder.due}
                    </div>
                    <div className="text-[10px] font-bold text-gray-800 mt-1">
                      {activeOrder.due === 0
                        ? 'PAID IN FULL (Do Not Collect Cash)'
                        : 'RIDER: Collect Exact Cash Amount Before Handover'}
                    </div>
                  </div>

                  <div className="py-2 border-b border-dashed border-black text-[11px]">
                    <div className="font-bold text-[10px] text-gray-600 uppercase mb-1">
                      {isEn ? 'Package Items:' : 'প্যাকেজের আইটেম:'}
                    </div>
                    <div className="space-y-1">
                      {activeOrder.items.map((i, idx) => (
                        <div key={idx} className="flex justify-between font-medium">
                          <span className="truncate max-w-[240px]">
                            • {i.name} {i.size ? `[Size: ${i.size}]` : ''}
                          </span>
                          <span className="font-bold font-mono">x{i.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-[9.5px] text-gray-700 flex justify-between items-end">
                  <div>
                    <div className="font-black text-black text-[11px]">
                      {isEn ? 'Sender: ALVINA Commerce' : 'প্রেরক: ALVINA Commerce'}
                    </div>
                    <div>Hotline: {config.whatsapp}</div>
                    <div>{config.storeAddress || 'Central Hub, Dhaka, Bangladesh'}</div>
                  </div>
                  <div className="text-right">
                    <div className="w-12 h-12 border-2 border-black p-0.5 rounded flex items-center justify-center font-mono text-[7px] text-center leading-none">
                      [ QR SCAN ]
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FORMAT 2: 2 INCH MINI ROLL STICKER (58mm) */}
            {format === 'roll2inch' && (
              <div
                id="printable-memo"
                style={{ width: '58mm', maxWidth: '100%' }}
                className="printable-slip-container bg-white text-black p-3 rounded-lg font-mono text-[10px] leading-tight select-none border-2 border-black"
              >
                <div className="text-center font-bold pb-1 border-b border-black">
                  <div className="text-xs">ALVINA COMMERCE</div>
                  <div className="text-[9px] uppercase">{courierName}</div>
                </div>

                <div className="py-1 border-b border-black">
                  <div className="font-black text-xs">ORDER #{activeOrder.id}</div>
                  <div className="font-bold text-xs">{activeOrder.phone}</div>
                  <div className="text-[9px] truncate">{activeOrder.customer}</div>
                  <div className="text-[9px] leading-tight mt-0.5">{activeOrder.address}</div>
                </div>

                <div className="my-1.5 p-1.5 bg-yellow-100 border-2 border-black text-center font-bold print-highlight-box">
                  <div className="text-[9px]">DUE COD:</div>
                  <div className="text-xl font-black">৳{activeOrder.due}</div>
                </div>

                <div className="text-[9px] pt-1 text-center">
                  <div>|||||||||||||||||||||</div>
                  <div>{consignmentId}</div>
                </div>
              </div>
            )}

            {/* FORMAT 3: 80mm POS RECEIPT SLIP */}
            {format === 'thermal' && (
              <div
                id="printable-memo"
                style={{ width: '80mm', maxWidth: '100%' }}
                className="printable-slip-container bg-white text-black p-4 rounded-lg font-mono text-[11px] leading-tight select-none border border-dashed border-gray-400"
              >
                <div className="text-center pb-2 border-b border-dashed border-black">
                  <div className="text-base font-extrabold tracking-tight font-sans">
                    ALVINA COMMERCE
                  </div>
                  <div className="text-[10px] text-gray-700 font-sans">Exclusive Boutique & Women&apos;s Wear</div>
                  <div className="text-[10px] text-gray-600 mt-0.5">Hotline: {config.whatsapp}</div>
                </div>

                <div className="py-2 border-b border-dashed border-black text-[10px] space-y-0.5">
                  <div className="flex justify-between font-bold text-xs">
                    <span>INVOICE #{activeOrder.id}</span>
                    <span className="text-[10px] font-normal">{formattedDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Channel: {activeOrder.source}</span>
                    <span>Courier: {courierName}</span>
                  </div>
                </div>

                <div className="py-2 border-b border-dashed border-black text-[10.5px]">
                  <div className="font-bold text-[11px]">Customer: {activeOrder.customer}</div>
                  <div className="font-bold text-xs tracking-wider">Phone: {activeOrder.phone}</div>
                  <div className="text-gray-800 mt-0.5 leading-snug">Address: {activeOrder.address}</div>
                </div>

                <div className="py-2 border-b border-dashed border-black">
                  <table className="w-full text-left text-[10.5px]">
                    <thead>
                      <tr className="border-b border-black text-[10px] font-bold">
                        <th className="pb-1">Item [Size]</th>
                        <th className="pb-1 text-center">Qty</th>
                        <th className="pb-1 text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {activeOrder.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="py-1 pr-1">
                            <div className="font-semibold">{item.name}</div>
                            {item.size && (
                              <span className="text-[9.5px] font-sans font-bold bg-gray-200 px-1 rounded">
                                Size: {item.size}
                              </span>
                            )}
                          </td>
                          <td className="py-1 text-center font-bold">x{item.qty}</td>
                          <td className="py-1 text-right tabular-nums">৳{item.price * item.qty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="py-2 border-b border-dashed border-black space-y-1 text-[10.5px]">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="tabular-nums">৳{activeOrder.subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping Fee:</span>
                    <span className="tabular-nums">+৳{activeOrder.charge}</span>
                  </div>
                  {activeOrder.discount > 0 && (
                    <div className="flex justify-between text-red-600 font-medium">
                      <span>Discount:</span>
                      <span className="tabular-nums">-৳{activeOrder.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold border-t border-gray-300 pt-1">
                    <span>Total Bill:</span>
                    <span className="tabular-nums">৳{activeOrder.total}</span>
                  </div>
                  {activeOrder.advance > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Advance Paid:</span>
                      <span className="tabular-nums">-৳{activeOrder.advance}</span>
                    </div>
                  )}
                </div>

                <div className="my-2.5 p-2 bg-gray-100 border-2 border-black rounded text-center print-highlight-box">
                  <div className="text-[10px] uppercase font-bold tracking-wider">
                    DUE COD AMOUNT
                  </div>
                  <div className="text-xl font-black tabular-nums tracking-tight">
                    ৳{activeOrder.due}
                  </div>
                </div>

                {showFooter && (
                  <div className="pt-2 text-center text-[9px] text-gray-600">
                    Thank you for shopping with us!
                  </div>
                )}
              </div>
            )}

            {/* FORMAT 4: STANDARD A4 FULL INVOICE */}
            {format === 'a4invoice' && (
              <div
                id="printable-memo"
                style={{ width: '190mm', maxWidth: '100%', minHeight: '240mm' }}
                className="printable-slip-container bg-white text-black p-6 rounded-lg font-sans text-xs select-none border border-gray-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start pb-4 border-b-2 border-[#0F2342]">
                    <div>
                      {showLogo && (
                        <div className="text-xl font-black tracking-tight text-[#0F2342]">
                          {config.storeName || 'ALVINA COMMERCE'}
                        </div>
                      )}
                      <div className="text-[11px] text-gray-600 font-medium">
                        {headerNote}
                      </div>
                      <div className="text-[10px] text-gray-500 mt-1">
                        Hotline: {config.whatsapp} | {config.storeAddress || 'Dhaka, Bangladesh'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="px-3 py-1 bg-[#0F2342] text-white rounded font-bold text-xs uppercase">
                        Tax / Retail Invoice
                      </div>
                      <div className="font-mono font-bold text-sm mt-1">INVOICE #{activeOrder.id}</div>
                      <div className="text-[10px] text-gray-500 font-mono">{formattedDate}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-3 border-b border-gray-200">
                    <div>
                      <span className="text-gray-500 text-[10px] block font-bold uppercase">BILL TO / RECIPIENT:</span>
                      <div className="font-bold text-sm text-black">{activeOrder.customer}</div>
                      <div className="font-mono text-xs font-semibold">{activeOrder.phone}</div>
                      <div className="text-gray-700 text-xs mt-0.5">{activeOrder.address}</div>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[10px] block font-bold uppercase">SHIPPING DETAILS:</span>
                      <div>Courier: <span className="font-bold">{courierName}</span></div>
                      <div>Consignment: <span className="font-mono">{consignmentId}</span></div>
                      <div>Payment: {activeOrder.paymentMethod}</div>
                      <div>Source: {activeOrder.source}</div>
                    </div>
                  </div>

                  <div className="py-3 border-b border-gray-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b-2 border-gray-300 font-bold text-gray-700">
                          <th className="pb-2">#</th>
                          <th className="pb-2">Item Description</th>
                          <th className="pb-2 text-center">Qty</th>
                          <th className="pb-2 text-right">Unit Price</th>
                          <th className="pb-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {activeOrder.items.map((it, idx) => (
                          <tr key={idx}>
                            <td className="py-2 text-gray-500 font-mono">{idx + 1}</td>
                            <td className="py-2">
                              <div className="font-bold text-gray-900">{it.name}</div>
                              {it.size && <div className="text-[10px] text-[#0F2342] font-semibold">Size: {it.size}</div>}
                            </td>
                            <td className="py-2 text-center font-bold">x{it.qty}</td>
                            <td className="py-2 text-right font-mono font-semibold">৳{it.price}</td>
                            <td className="py-2 text-right font-mono font-semibold">৳{it.price * it.qty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="py-3 space-y-1 text-xs text-right">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal:</span>
                      <span className="font-mono font-semibold">৳{activeOrder.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Delivery Charge:</span>
                      <span className="font-mono font-semibold">+৳{activeOrder.charge}</span>
                    </div>
                    {activeOrder.discount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Discount:</span>
                        <span className="font-mono font-semibold">-৳{activeOrder.discount}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-sm pt-2 border-t border-gray-300">
                      <span>Total Amount:</span>
                      <span className="font-mono text-[#0F2342] font-black">৳{activeOrder.total}</span>
                    </div>
                    {activeOrder.advance > 0 && (
                      <div className="flex justify-between text-green-700">
                        <span>Advance Received:</span>
                        <span className="font-mono font-semibold">-৳{activeOrder.advance}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base bg-yellow-100 p-2.5 rounded mt-2 border-2 border-black text-black print-highlight-box">
                      <span>DUE CASH ON DELIVERY (COD):</span>
                      <span className="font-mono text-black font-black">৳{activeOrder.due}</span>
                    </div>
                  </div>
                </div>

                {showFooter && (
                  <div className="pt-4 text-center text-[10px] text-gray-500 border-t border-gray-200">
                    {footerNote}
                  </div>
                )}
              </div>
            )}

            {/* FORMAT 5: A5 HALF-SHEET SLIP */}
            {format === 'a5slip' && (
              <div
                id="printable-memo"
                style={{ width: '148mm', minHeight: '190mm', maxWidth: '100%' }}
                className="printable-slip-container bg-white text-black p-5 rounded-lg font-sans text-xs select-none border-2 border-dashed border-gray-400 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center pb-2 border-b-2 border-black">
                    <div>
                      <div className="font-black text-base text-black">ALVINA COMMERCE</div>
                      <div className="text-[10px] text-gray-600">Order Delivery Slip</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-xs bg-black text-white px-2 py-0.5 rounded">
                        #{activeOrder.id}
                      </div>
                      <div className="text-[9px] text-gray-500 mt-0.5">{formattedDate}</div>
                    </div>
                  </div>

                  <div className="py-2 border-b border-gray-300 text-[11px] space-y-0.5">
                    <div><span className="font-bold">Customer:</span> {activeOrder.customer} ({activeOrder.phone})</div>
                    <div><span className="font-bold">Address:</span> {activeOrder.address}</div>
                    <div><span className="font-bold">Courier:</span> {courierName} ({consignmentId})</div>
                  </div>

                  <div className="py-2 border-b border-gray-300">
                    {activeOrder.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] py-0.5">
                        <span>• {it.name} {it.size ? `[${it.size}]` : ''} x{it.qty}</span>
                        <span className="font-mono font-semibold">৳{it.price * it.qty}</span>
                      </div>
                    ))}
                  </div>

                  <div className="my-2 p-2 bg-yellow-100 border border-black rounded text-center print-highlight-box">
                    <span className="font-bold text-[11px] block">TOTAL COD TO COLLECT:</span>
                    <span className="text-2xl font-black font-mono">৳{activeOrder.due}</span>
                  </div>
                </div>

                {showFooter && (
                  <div className="text-center text-[9px] text-gray-500">
                    {footerNote} | Helpline: {config.whatsapp}
                  </div>
                )}
              </div>
            )}

            {/* FORMAT 6: CUSTOM DIMENSION STICKER / INVOICE */}
            {format === 'custom' && (
              <div
                id="printable-memo"
                style={{ width: `${customWidthMm}mm`, minHeight: `${customHeightMm}mm`, maxWidth: '100%' }}
                className="printable-slip-container bg-white text-black p-3 rounded-lg font-sans text-[11px] select-none border-2 border-black flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-1.5 border-b-2 border-black">
                    <div>
                      {showLogo && <div className="font-black text-sm uppercase">{config.storeName || 'ALVINA'}</div>}
                      <div className="text-[9px] font-bold text-gray-700">{courierName}</div>
                    </div>
                    <div className="text-right font-mono font-black text-xs bg-black text-white px-2 py-0.5 rounded">
                      #{activeOrder.id}
                    </div>
                  </div>
                  {showBarcode && (
                    <div className="py-1.5 border-b border-black text-center bg-gray-50">
                      <div className="font-mono font-bold tracking-widest text-xs">|||| ||| || |||| || |||</div>
                      <div className="font-mono text-[9px]">*{consignmentId}*</div>
                    </div>
                  )}
                  <div className="py-2 border-b border-black space-y-0.5">
                    <div className="font-black text-sm">{activeOrder.customer}</div>
                    <div className="font-mono font-bold text-xs">{activeOrder.phone}</div>
                    <div className="text-[10px]">{activeOrder.address}</div>
                  </div>
                  <div className="my-2 p-2 bg-yellow-100 border-2 border-black rounded text-center print-highlight-box">
                    <div className="text-[9px] font-bold uppercase">DUE COD ({customWidthMm}×{customHeightMm}mm)</div>
                    <div className="text-xl font-black font-mono">৳{activeOrder.due}</div>
                  </div>
                  <div className="space-y-0.5 text-[10px]">
                    {activeOrder.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span className="truncate">{it.name} {it.size ? `[${it.size}]` : ''}</span>
                        <span className="font-mono font-bold">×{it.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {showFooter && (
                  <div className="pt-2 border-t border-dashed border-black text-[9px] text-center text-gray-600">
                    {footerNote}
                  </div>
                )}
              </div>
            )}

            {/* FORMAT 7: PACKING SLIP */}
            {format === 'packingSlip' && (
              <div
                id="printable-memo"
                style={{ width: '190mm', maxWidth: '100%', minHeight: '220mm' }}
                className="printable-slip-container bg-white text-black p-6 rounded-lg font-sans text-xs select-none border border-gray-300 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start pb-3 border-b-2 border-black">
                    <div>
                      <div className="text-xl font-black tracking-tight">{config.storeName || 'ALVINA'}</div>
                      <div className="text-[11px] font-bold uppercase text-gray-600">Warehouse Packing Slip</div>
                    </div>
                    <div className="text-right">
                      <div className="px-3 py-1 bg-black text-white font-mono font-bold text-xs rounded">
                        PACKING #{activeOrder.orderNumber || activeOrder.id}
                      </div>
                      <div className="text-[10px] font-mono text-gray-600 mt-1">{formattedDate}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 p-3 rounded-lg border border-gray-300 bg-gray-50">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gray-500">SHIP TO:</div>
                      <div className="font-bold text-sm">{activeOrder.customer}</div>
                      <div className="font-mono font-semibold text-xs">{activeOrder.phone}</div>
                      <div className="text-xs text-gray-700 mt-0.5">{activeOrder.address}</div>
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-bold uppercase text-gray-500">DISPATCH INFO:</div>
                      <div>Delivery: <span className="font-bold">{courierName}</span></div>
                      <div>Consignment: <span className="font-mono">{consignmentId}</span></div>
                      <div>Source: <span className="font-semibold">{activeOrder.source}</span></div>
                      <div>Total Qty: <span className="font-mono font-bold">{activeOrder.items.reduce((s, i) => s + Number(i.qty || 1), 0)} pcs</span></div>
                    </div>
                  </div>

                  <table className="w-full text-left text-xs border border-gray-300">
                    <thead className="bg-gray-100 border-b border-gray-300">
                      <tr>
                        <th className="p-2.5 w-8">#</th>
                        <th className="p-2.5">Item / Product</th>
                        <th className="p-2.5">Size / Variant</th>
                        <th className="p-2.5 text-center">Qty</th>
                        <th className="p-2.5 text-center">Packed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {activeOrder.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-mono text-gray-500">{idx + 1}</td>
                          <td className="p-2.5 font-bold">{it.name}</td>
                          <td className="p-2.5 font-mono">{it.size || 'Standard'}</td>
                          <td className="p-2.5 text-center font-mono font-bold">×{it.qty}</td>
                          <td className="p-2.5 text-center font-mono">[ &nbsp; ]</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {activeOrder.note && (
                    <div className="p-2.5 border border-dashed border-gray-400 rounded text-[11px]">
                      <strong>Note:</strong> {activeOrder.note}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-300 flex items-center justify-between text-[10px] text-gray-600">
                  <span>Packed By: ________________________</span>
                  <span>QC Checked: ________________________</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
