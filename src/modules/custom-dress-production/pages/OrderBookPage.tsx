import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Filter,
  MoreHorizontal,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CustomDressDesign,
  CustomDressImportLog,
  CustomDressOrder,
  CustomDressOrderSource,
  CustomDressStateBundle,
} from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  exportRowsToCsv,
  exportRowsToExcelHtml,
  formatBdt,
  getStatusBadgeClass,
  normalizeBdPhone,
  openPrintableDocument,
  parseDelimitedSheet,
} from '../utils/cdpHelpers';

interface OrderBookPageProps {
  state: CustomDressStateBundle;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

interface DraftItemRow {
  id?: string;
  designId?: string;
  designCode: string;
  designName: string;
  imageUrl?: string;
  quantity: number;
  dressSize: string;
  pantSize: string;
  pantLength: string;
  customMeasurements: string;
  unitPrice: number;
  materialCostPerPiece: number;
  karigorRateSnapshot: number;
  tailorRateSnapshot: number;
  notes: string;
}

export const OrderBookPage: React.FC<OrderBookPageProps> = ({
  state,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNavigateTab,
  onNotify,
}) => {
  const canCreate = permissionService.hasPermission(userRole, 'cdp.orders.create', staffGrantedPermissions);
  const canEdit = permissionService.hasPermission(userRole, 'cdp.orders.edit', staffGrantedPermissions);
  const canCancel = permissionService.hasPermission(userRole, 'cdp.orders.cancel', staffGrantedPermissions);
  const canImport = permissionService.hasPermission(userRole, 'cdp.import.run', staffGrantedPermissions);

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [designFilter, setDesignFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [billingFilter, setBillingFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'amount_desc' | 'qty_desc'>('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [compactRows, setCompactRows] = useState(false);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);

  const [visibleCols, setVisibleCols] = useState<Record<string, boolean>>({
    sl: true,
    date: true,
    orderId: true,
    image: true,
    name: true,
    phone: true,
    designName: true,
    designCode: true,
    qty: true,
    dressSize: true,
    pant: true,
    total: true,
    note: true,
    karigor: true,
    tailor: true,
    status: true,
    billing: true,
  });

  // Order Create/Edit Modal
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<CustomDressOrder | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [orderSource, setOrderSource] = useState<CustomDressOrderSource>('Manual');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'sub_dhaka' | 'outside'>('dhaka');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [specialNote, setSpecialNote] = useState('');
  const [draftItems, setDraftItems] = useState<DraftItemRow[]>([]);
  const [phoneMatches, setPhoneMatches] = useState<CustomDressOrder[]>([]);

  // Google Sheet Import Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('google_sheet_orders.csv');
  const [rawPasteText, setRawPasteText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<{
    rowNum: number;
    customerName: string;
    customerPhone: string;
    designName: string;
    designCode: string;
    quantity: number;
    dressSize: string;
    pantSize: string;
    unitPrice: number;
    orderDate: string;
    orderSource: string;
    deliveryAddress: string;
    specialNote: string;
    duplicatePhone: boolean;
    error?: string;
  }[]>([]);
  const [importing, setImporting] = useState(false);

  const activeDesigns = useMemo(
    () => state.designs.filter((d) => !d.isArchived && d.isActive),
    [state.designs]
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = state.orders.filter((o) => {
      if (dateFrom && o.orderDate < dateFrom) return false;
      if (dateTo && o.orderDate > dateTo) return false;
      if (sourceFilter !== 'All' && o.orderSource !== sourceFilter) return false;
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (billingFilter !== 'All' && o.billingStatus !== billingFilter) return false;
      if (
        designFilter !== 'All' &&
        !o.items.some((i) => i.designCode === designFilter || i.designName === designFilter)
      ) {
        return false;
      }
      if (q) {
        const itemText = o.items.map((i) => `${i.designCode} ${i.designName} ${i.karigorName || ''} ${i.tailorName || ''}`).join(' ').toLowerCase();
        const hay = `${o.orderCode} ${o.serialNo} ${o.customerName} ${o.customerPhone} ${o.specialNote || ''} ${itemText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'oldest') return a.serialNo - b.serialNo;
      if (sortBy === 'amount_desc') return b.grandTotal - a.grandTotal;
      if (sortBy === 'qty_desc') return b.totalQuantity - a.totalQuantity;
      return b.serialNo - a.serialNo;
    });
    return list;
  }, [state.orders, search, dateFrom, dateTo, sourceFilter, designFilter, statusFilter, billingFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const pagedOrders = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, page, pageSize, totalPages]);

  const defaultRowFromDesign = (d?: CustomDressDesign): DraftItemRow => ({
    designId: d?.id,
    designCode: d?.designCode || '',
    designName: d?.designName || '',
    imageUrl: d?.imageUrl,
    quantity: 1,
    dressSize: d?.availableSizes?.[1] || d?.availableSizes?.[0] || '38',
    pantSize: d?.pantOptions?.[0] || 'Straight Pant',
    pantLength: '',
    customMeasurements: '',
    unitPrice: d?.defaultSellingPrice ?? 0,
    materialCostPerPiece: d?.defaultMaterialCost ?? 0,
    karigorRateSnapshot: d?.defaultKarigorRate ?? state.settings.defaultKarigorRate,
    tailorRateSnapshot: d?.defaultTailorRate ?? state.settings.defaultTailorRate,
    notes: '',
  });

  const openNewOrderModal = () => {
    setEditingOrder(null);
    setOrderDate(new Date().toISOString().slice(0, 10));
    setOrderSource('Manual');
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryAddress('');
    setDeliveryZone('dhaka');
    setDiscountAmount(0);
    setAdvanceAmount(0);
    setExpectedDeliveryDate('');
    setSpecialNote('');
    setPhoneMatches([]);
    setDraftItems([defaultRowFromDesign(activeDesigns[0])]);
    setOrderModalOpen(true);
  };

  const openEditOrderModal = (order: CustomDressOrder) => {
    setEditingOrder(order);
    setOrderDate(order.orderDate);
    setOrderSource(order.orderSource);
    setCustomerName(order.customerName);
    setCustomerPhone(order.customerPhone);
    setDeliveryAddress(order.deliveryAddress || '');
    setDeliveryZone(order.deliveryZone || 'dhaka');
    setDiscountAmount(order.discountAmount || 0);
    setAdvanceAmount(order.advanceAmount || 0);
    setExpectedDeliveryDate(order.expectedDeliveryDate || '');
    setSpecialNote(order.specialNote || '');
    setPhoneMatches([]);
    setDraftItems(
      order.items.map((it) => ({
        id: it.id,
        designId: it.designId,
        designCode: it.designCode,
        designName: it.designName,
        imageUrl: it.imageUrl,
        quantity: it.quantity,
        dressSize: it.dressSize,
        pantSize: it.pantSize || '',
        pantLength: it.pantLength || '',
        customMeasurements: it.customMeasurements || '',
        unitPrice: it.unitPrice,
        materialCostPerPiece: it.materialCostPerPiece,
        karigorRateSnapshot: it.karigorRateSnapshot,
        tailorRateSnapshot: it.tailorRateSnapshot,
        notes: it.notes || '',
      }))
    );
    setOrderModalOpen(true);
  };

  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    const norm = normalizeBdPhone(val);
    if (norm.length >= 6) {
      const matches = state.orders.filter(
        (o) => o.id !== editingOrder?.id && (o.normalizedPhone.includes(norm) || o.customerPhone.includes(val))
      );
      setPhoneMatches(matches);
    } else {
      setPhoneMatches([]);
    }
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !normalizeBdPhone(customerPhone)) {
      onNotify?.('error', 'Valid Customer Name and Phone Number are required.');
      return;
    }
    if (draftItems.length === 0 || draftItems.some((it) => !it.designName.trim() || it.quantity < 1)) {
      onNotify?.('error', 'Each order line requires a valid Design and Quantity >= 1.');
      return;
    }

    setSavingOrder(true);
    try {
      const res = await customDressApi.saveOrder({
        id: editingOrder?.id,
        orderDate,
        orderSource,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        deliveryZone,
        discountAmount,
        advanceAmount,
        expectedDeliveryDate: expectedDeliveryDate || undefined,
        specialNote: specialNote.trim(),
        items: draftItems,
      });
      onStateUpdated(res.state);
      setOrderModalOpen(false);
      onNotify?.(
        res.duplicateWarning ? 'warning' : 'success',
        res.duplicateWarning
          ? `Saved ${res.order.orderCode} (Note: existing phone found in Customer/Order records — kept separate without auto-merging).`
          : `Saved Custom Dress Order ${res.order.orderCode}.`
      );
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save Custom Dress Order.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDuplicateOrder = async (order: CustomDressOrder) => {
    try {
      const res = await customDressApi.duplicateOrder(order.id);
      onStateUpdated(res.state);
      setOpenActionRowId(null);
      onNotify?.('success', `Duplicated ${order.orderCode} to ${res.order.orderCode}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to duplicate order.');
    }
  };

  const handleCancelOrder = async (order: CustomDressOrder) => {
    const reason = window.prompt(`Cancel reason for ${order.orderCode}:`, 'Cancelled by customer') || '';
    if (!reason.trim()) return;
    try {
      const res = await customDressApi.cancelOrder(order.id, reason);
      onStateUpdated(res.state);
      setOpenActionRowId(null);
      onNotify?.('info', `Cancelled order ${order.orderCode}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Unable to cancel order.');
    }
  };

  const handleParseImportText = (txt: string, file = importFileName) => {
    setRawPasteText(txt);
    setImportFileName(file);
    const { rows } = parseDelimitedSheet(txt);
    const preview = rows.map((r, idx) => {
      const lowerMap: Record<string, string> = {};
      Object.entries(r).forEach(([k, v]) => {
        lowerMap[k.trim().toLowerCase()] = v;
      });
      const cName = lowerMap['name'] || lowerMap['customer name'] || lowerMap['customer'] || '';
      const cPhone = lowerMap['phone no.'] || lowerMap['phone no'] || lowerMap['phone'] || lowerMap['mobile'] || '';
      const dName = lowerMap['design name'] || lowerMap['design'] || '';
      const dCode = lowerMap['design code'] || lowerMap['code'] || '';
      const qty = Number(lowerMap['qty'] || lowerMap['quantity'] || 1) || 1;
      const dSize = lowerMap['dress size'] || lowerMap['size'] || '38';
      const pSize = lowerMap['pant'] || lowerMap['pant size'] || '';
      const totalOrPrice = Number((lowerMap['total'] || lowerMap['price'] || '0').replace(/[^0-9.]/g, '')) || 0;
      const unitPrice = qty > 0 && lowerMap['total'] ? Math.round(totalOrPrice / qty) : totalOrPrice;
      const norm = normalizeBdPhone(cPhone);
      const duplicatePhone = Boolean(norm && state.orders.some((o) => o.normalizedPhone === norm));
      let error: string | undefined;
      if (!cName) error = 'Missing Name';
      else if (!norm) error = 'Invalid Phone';
      else if (!dName) error = 'Missing Design Name';

      return {
        rowNum: idx + 1,
        customerName: cName,
        customerPhone: cPhone,
        designName: dName,
        designCode: dCode,
        quantity: qty,
        dressSize: dSize,
        pantSize: pSize,
        unitPrice,
        orderDate: lowerMap['date'] || new Date().toISOString().slice(0, 10),
        orderSource: lowerMap['source'] || 'Manual',
        deliveryAddress: lowerMap['address'] || lowerMap['delivery address'] || '',
        specialNote: lowerMap['note'] || lowerMap['special note'] || '',
        duplicatePhone,
        error,
      };
    });
    setParsedPreview(preview);
  };

  const handleConfirmImport = async () => {
    const validRows = parsedPreview.filter((r) => !r.error);
    if (validRows.length === 0) {
      onNotify?.('error', 'No valid rows available to import.');
      return;
    }
    setImporting(true);
    try {
      const res = await customDressApi.importOrders(importFileName, validRows);
      onStateUpdated(res.state);
      setImportModalOpen(false);
      setRawPasteText('');
      setParsedPreview([]);
      onNotify?.('success', `Imported ${res.log.importedCount} orders (${res.log.skippedCount} skipped, ${res.log.duplicateWarningsCount} duplicate phone warnings).`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Sheet import failed.');
    } finally {
      setImporting(false);
    }
  };

  const exportSheetRows = () => {
    const headers = ['SL', 'Date', 'Order ID', 'Name', 'Phone No.', 'Design Name', 'Design Code', 'Qty', 'Dress Size', 'Pant', 'Total', 'Note', 'Karigor', 'Tailor', 'Status', 'Billing'];
    const rows = filteredOrders.map((o) => [
      o.serialNo,
      o.orderDate,
      o.orderCode,
      o.customerName,
      o.customerPhone,
      o.items.map((i) => i.designName).join(' + '),
      o.items.map((i) => i.designCode).join(', '),
      o.totalQuantity,
      o.items.map((i) => i.dressSize).join(', '),
      o.items.map((i) => i.pantSize || '-').join(', '),
      o.grandTotal,
      o.specialNote || '',
      o.items.map((i) => i.karigorName || '-').join(', '),
      o.items.map((i) => i.tailorName || '-').join(', '),
      o.status,
      o.billingStatus,
    ]);
    return { headers, rows };
  };

  const draftSubtotal = draftItems.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unitPrice || 0), 0);
  const draftZoneFee = deliveryZone === 'dhaka' ? 80 : deliveryZone === 'sub_dhaka' ? 100 : 150;
  const draftGrand = Math.max(0, draftSubtotal - Number(discountAmount || 0) + draftZoneFee);
  const draftDue = Math.max(0, draftGrand - Number(advanceAmount || 0));

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-pink-600" />
              <span>Order Book</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] tabular-nums">
                {filteredOrders.length} orders
              </span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              Spreadsheet-grade custom dress intake preserving all 10 manual sheet columns, multi-design orders, Karigor/Tailor status & QC billing links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canImport && (
              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-xs font-semibold text-[var(--admin-text)] whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Google Sheet Import</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const { headers, rows } = exportSheetRows();
                exportRowsToCsv(`alvina-custom-order-book-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-alt)] text-xs font-semibold text-[var(--admin-text)] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const { headers, rows } = exportSheetRows();
                exportRowsToExcelHtml('alvina-custom-order-book', 'ALVINA Custom Dress Order Book', headers, rows);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-alt)] text-xs font-semibold text-[var(--admin-text)] whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const { headers, rows } = exportSheetRows();
                openPrintableDocument(
                  'ALVINA Custom Dress Order Book',
                  `<h2>ALVINA — Custom Dress Order Book</h2><div class="meta">Printed ${new Date().toLocaleString()} · ${rows.length} Orders</div><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${String(c ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-alt)] text-xs font-semibold text-[var(--admin-text)] whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            {canCreate && (
              <button
                type="button"
                onClick={openNewOrderModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white hover:opacity-95 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Order</span>
              </button>
            )}
          </div>
        </div>

        {/* Search + 7 Filters + View Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-8 gap-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="lg:col-span-2 relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search Order ID, customer, phone, design, note..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-pink-500"
            />
          </div>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            title="Order Date From"
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] tabular-nums"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            title="Order Date To"
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] tabular-nums"
          />
          <select
            value={sourceFilter}
            onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Source: All</option>
            <option value="Facebook Page">Facebook Page</option>
            <option value="Website">Website</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Manual">Manual</option>
          </select>
          <select
            value={designFilter}
            onChange={(e) => { setDesignFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Design: All</option>
            {state.designs.map((d) => (
              <option key={d.id} value={d.designCode}>{d.designCode} — {d.designName}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
          >
            <option value="All">Status: All</option>
            <option value="Pending Production">Pending Production</option>
            <option value="Karigor In Progress">Karigor In Progress</option>
            <option value="Karigor Completed">Karigor Completed</option>
            <option value="Tailoring In Progress">Tailoring In Progress</option>
            <option value="Ready for QC">Ready for QC</option>
            <option value="Ready for Billing">Ready for Billing</option>
            <option value="Ready to Ship">Ready to Ship</option>
            <option value="Courier Booked">Courier Booked</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <div className="flex items-center gap-1.5">
            <select
              value={billingFilter}
              onChange={(e) => { setBillingFilter(e.target.value); setPage(1); }}
              className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            >
              <option value="All">Billing: All</option>
              <option value="Pending Production">Pending Production</option>
              <option value="Ready for Billing">Ready for Billing</option>
              <option value="Partially Billed">Partially Billed</option>
              <option value="Billed">Billed</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--admin-text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
              >
                <option value="newest">Newest (SL Desc)</option>
                <option value="oldest">Oldest (SL Asc)</option>
                <option value="amount_desc">Highest Amount</option>
                <option value="qty_desc">Highest Quantity</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setCompactRows((v) => !v)}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] font-medium cursor-pointer"
            >
              Row Density: {compactRows ? 'Compact' : 'Comfortable'}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowColumnMenu((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] font-medium cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Columns</span>
              </button>
              {showColumnMenu && (
                <div className="absolute left-0 top-full mt-1 z-30 w-56 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-lg grid grid-cols-2 gap-1.5 text-xs">
                  {Object.keys(visibleCols).map((colKey) => (
                    <label key={colKey} className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--admin-text)] capitalize">
                      <input
                        type="checkbox"
                        checked={visibleCols[colKey]}
                        onChange={(e) => setVisibleCols((prev) => ({ ...prev, [colKey]: e.target.checked }))}
                      />
                      <span>{colKey}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {(search || dateFrom || dateTo || sourceFilter !== 'All' || designFilter !== 'All' || statusFilter !== 'All' || billingFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDateFrom('');
                setDateTo('');
                setSourceFilter('All');
                setDesignFilter('All');
                setStatusFilter('All');
                setBillingFilter('All');
                setPage(1);
              }}
              className="text-pink-600 font-semibold hover:underline cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Spreadsheet Table */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[11px] font-semibold uppercase tracking-wide text-[var(--admin-text-muted)]">
                {visibleCols.sl && <th className="px-3 py-2.5 whitespace-nowrap">SL</th>}
                {visibleCols.date && <th className="px-3 py-2.5 whitespace-nowrap">Date</th>}
                {visibleCols.orderId && <th className="px-3 py-2.5 whitespace-nowrap">Order ID</th>}
                {visibleCols.image && <th className="px-3 py-2.5 whitespace-nowrap">Img</th>}
                {visibleCols.name && <th className="px-3 py-2.5 whitespace-nowrap">Name</th>}
                {visibleCols.phone && <th className="px-3 py-2.5 whitespace-nowrap">Phone No.</th>}
                {visibleCols.designName && <th className="px-3 py-2.5 whitespace-nowrap">Design Name</th>}
                {visibleCols.designCode && <th className="px-3 py-2.5 whitespace-nowrap">Design Code</th>}
                {visibleCols.qty && <th className="px-3 py-2.5 text-right whitespace-nowrap">Qty</th>}
                {visibleCols.dressSize && <th className="px-3 py-2.5 whitespace-nowrap">Dress Size</th>}
                {visibleCols.pant && <th className="px-3 py-2.5 whitespace-nowrap">Pant</th>}
                {visibleCols.total && <th className="px-3 py-2.5 text-right whitespace-nowrap">Total</th>}
                {visibleCols.note && <th className="px-3 py-2.5 whitespace-nowrap">Note</th>}
                {visibleCols.karigor && <th className="px-3 py-2.5 whitespace-nowrap">Karigor</th>}
                {visibleCols.tailor && <th className="px-3 py-2.5 whitespace-nowrap">Tailor</th>}
                {visibleCols.status && <th className="px-3 py-2.5 whitespace-nowrap">Status</th>}
                {visibleCols.billing && <th className="px-3 py-2.5 whitespace-nowrap">Billing</th>}
                <th className="px-3 py-2.5 text-right whitespace-nowrap sticky right-0 bg-[var(--admin-surface-alt)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)] text-xs text-[var(--admin-text)]">
              {pagedOrders.length === 0 ? (
                <tr>
                  <td colSpan={18} className="px-4 py-12 text-center text-[var(--admin-text-muted)]">
                    No custom dress orders match your filters. Click <strong className="text-[var(--admin-text)]">Add New Order</strong> or <strong className="text-[var(--admin-text)]">Google Sheet Import</strong> to start.
                  </td>
                </tr>
              ) : (
                pagedOrders.map((order) => {
                  const py = compactRows ? 'py-1.5' : 'py-2.5';
                  const firstImg = order.items.find((i) => i.imageUrl)?.imageUrl;
                  return (
                    <tr key={order.id} className="hover:bg-[var(--admin-surface-alt)]/60 transition-colors">
                      {visibleCols.sl && <td className={`px-3 ${py} font-mono tabular-nums text-[var(--admin-text-muted)]`}>{order.serialNo}</td>}
                      {visibleCols.date && <td className={`px-3 ${py} tabular-nums whitespace-nowrap`}>{order.orderDate}</td>}
                      {visibleCols.orderId && (
                        <td className={`px-3 ${py} whitespace-nowrap`}>
                          <div className="font-bold tabular-nums">{order.orderCode}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">{order.orderSource}</div>
                        </td>
                      )}
                      {visibleCols.image && (
                        <td className={`px-3 ${py}`}>
                          {firstImg ? (
                            <img src={firstImg} alt={order.orderCode} className="w-8 h-8 rounded-lg object-cover border border-[var(--admin-border)]" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-center text-[10px] font-bold text-[var(--admin-text-muted)]">
                              {order.items[0]?.designCode?.slice(0, 2) || 'CD'}
                            </div>
                          )}
                        </td>
                      )}
                      {visibleCols.name && (
                        <td className={`px-3 ${py} whitespace-nowrap font-medium`}>
                          <div>{order.customerName}</div>
                          {!order.addressConfirmed && (
                            <span className="text-[10px] text-amber-600 font-semibold">Address Pending</span>
                          )}
                        </td>
                      )}
                      {visibleCols.phone && <td className={`px-3 ${py} font-mono tabular-nums whitespace-nowrap`}>{order.customerPhone}</td>}
                      {visibleCols.designName && (
                        <td className={`px-3 ${py} max-w-[180px]`}>
                          <div className="truncate font-medium" title={order.items.map((i) => i.designName).join(', ')}>
                            {order.items.map((i) => `${i.designName} (${i.quantity})`).join(' + ')}
                          </div>
                        </td>
                      )}
                      {visibleCols.designCode && (
                        <td className={`px-3 ${py} font-mono whitespace-nowrap`}>
                          {order.items.map((i) => i.designCode).join(', ')}
                        </td>
                      )}
                      {visibleCols.qty && <td className={`px-3 ${py} text-right font-bold tabular-nums`}>{order.totalQuantity}</td>}
                      {visibleCols.dressSize && (
                        <td className={`px-3 ${py} whitespace-nowrap`}>
                          {order.items.map((i) => i.dressSize).join(', ')}
                        </td>
                      )}
                      {visibleCols.pant && (
                        <td className={`px-3 ${py} whitespace-nowrap text-[var(--admin-text-muted)]`}>
                          {order.items.map((i) => i.pantSize || '-').join(', ')}
                        </td>
                      )}
                      {visibleCols.total && (
                        <td className={`px-3 ${py} text-right font-bold tabular-nums whitespace-nowrap`}>
                          <div>{formatBdt(order.grandTotal)}</div>
                          {order.dueAmount > 0 && (
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-normal">Due {formatBdt(order.dueAmount)}</div>
                          )}
                        </td>
                      )}
                      {visibleCols.note && (
                        <td className={`px-3 ${py} max-w-[140px] truncate text-[var(--admin-text-muted)]`} title={order.specialNote || ''}>
                          {order.specialNote || '—'}
                        </td>
                      )}
                      {visibleCols.karigor && (
                        <td className={`px-3 ${py} whitespace-nowrap text-[var(--admin-text-muted)]`}>
                          {Array.from(new Set(order.items.map((i) => i.karigorName).filter(Boolean))).join(', ') || 'Unassigned'}
                        </td>
                      )}
                      {visibleCols.tailor && (
                        <td className={`px-3 ${py} whitespace-nowrap text-[var(--admin-text-muted)]`}>
                          {Array.from(new Set(order.items.map((i) => i.tailorName).filter(Boolean))).join(', ') || 'Unassigned'}
                        </td>
                      )}
                      {visibleCols.status && (
                        <td className={`px-3 ${py} whitespace-nowrap`}>
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getStatusBadgeClass(order.status)}`}>
                            {order.status}
                          </span>
                        </td>
                      )}
                      {visibleCols.billing && (
                        <td className={`px-3 ${py} whitespace-nowrap`}>
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${getStatusBadgeClass(order.billingStatus)}`}>
                            {order.latestInvoiceNumber ? order.latestInvoiceNumber : order.billingStatus}
                          </span>
                        </td>
                      )}
                      <td className={`px-3 ${py} text-right whitespace-nowrap sticky right-0 bg-[var(--admin-surface)]`}>
                        <div className="relative inline-flex items-center gap-1">
                          {canEdit && order.status !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => openEditOrderModal(order)}
                              title="Edit Order"
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setOpenActionRowId(openActionRowId === order.id ? null : order.id)}
                            title="More Workflow Actions"
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>

                          {openActionRowId === order.id && (
                            <div className="absolute right-0 top-full mt-1 z-30 w-52 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl shadow-xl py-1.5 text-left text-xs">
                              <button
                                type="button"
                                onClick={() => { setOpenActionRowId(null); onNavigateTab('cdp_production', order.id); }}
                                className="w-full px-3 py-1.5 hover:bg-[var(--admin-surface-alt)] text-left cursor-pointer"
                              >
                                Assign / Receive Karigor
                              </button>
                              <button
                                type="button"
                                onClick={() => { setOpenActionRowId(null); onNavigateTab('cdp_tailoring', order.id); }}
                                className="w-full px-3 py-1.5 hover:bg-[var(--admin-surface-alt)] text-left cursor-pointer"
                              >
                                Assign / Receive Tailor
                              </button>
                              <button
                                type="button"
                                onClick={() => { setOpenActionRowId(null); onNavigateTab('cdp_quality_check', order.id); }}
                                className="w-full px-3 py-1.5 hover:bg-[var(--admin-surface-alt)] text-left cursor-pointer"
                              >
                                Perform Quality Check
                              </button>
                              <button
                                type="button"
                                onClick={() => { setOpenActionRowId(null); onNavigateTab('cdp_customer_lookup', order.id); }}
                                className="w-full px-3 py-1.5 hover:bg-[var(--admin-surface-alt)] text-left cursor-pointer"
                              >
                                Customer Lookup & Address
                              </button>
                              {order.items.some((i) => i.qcApprovedQty > i.invoicedQty) && (
                                <button
                                  type="button"
                                  onClick={() => { setOpenActionRowId(null); onNavigateTab('cdp_automatic_billing', order.id); }}
                                  className="w-full px-3 py-1.5 hover:bg-[var(--admin-surface-alt)] text-left font-semibold text-indigo-600 cursor-pointer"
                                >
                                  Generate Final Invoice
                                </button>
                              )}
                              {canCreate && (
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateOrder(order)}
                                  className="w-full px-3 py-1.5 hover:bg-[var(--admin-surface-alt)] text-left flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" /> Duplicate Order
                                </button>
                              )}
                              {canCancel && order.status !== 'Cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelOrder(order)}
                                  className="w-full px-3 py-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 text-left flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" /> Cancel Order
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--admin-text-muted)]">
          <div className="tabular-nums">
            Page {Math.min(page, totalPages)} of {totalPages} · {filteredOrders.length} total orders
          </div>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            >
              <option value={15}>15 / page</option>
              <option value={30}>30 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Multi-Design Order Modal */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveOrder}
            className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  {editingOrder ? `Edit Order ${editingOrder.orderCode}` : 'New Custom Dress Order (Multi-Design Supported)'}
                </h3>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Karigor & Tailor rates are snapshotted per design item so future catalog rate changes never alter existing orders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Order Date</label>
                <input
                  type="date"
                  required
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Order Source</label>
                <select
                  value={orderSource}
                  onChange={(e) => setOrderSource(e.target.value as CustomDressOrderSource)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="Facebook Page">Facebook Page</option>
                  <option value="Website">Website</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full customer name"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            {phoneMatches.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Duplicate Phone Notice:</strong> {phoneMatches.length} prior order(s) found for this phone ({phoneMatches[0].customerName}). You may proceed safely—ALVINA will not auto-merge separate customers.
                  {phoneMatches[0].deliveryAddress && !deliveryAddress && (
                    <button
                      type="button"
                      onClick={() => setDeliveryAddress(phoneMatches[0].deliveryAddress || '')}
                      className="ml-2 underline font-semibold cursor-pointer"
                    >
                      Reuse Saved Address
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Multi-Design Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[var(--admin-text-muted)]">
                  Designs in This Order ({draftItems.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setDraftItems((prev) => [...prev, defaultRowFromDesign(activeDesigns[0])])}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Another Design
                </button>
              </div>

              <div className="space-y-2">
                {draftItems.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-7 gap-2 text-xs items-end"
                  >
                    <div className="col-span-2">
                      <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Catalog Design</label>
                      <select
                        value={row.designId || ''}
                        onChange={(e) => {
                          const found = state.designs.find((d) => d.id === e.target.value);
                          setDraftItems((prev) =>
                            prev.map((it, i) =>
                              i === idx
                                ? found
                                  ? {
                                      ...it,
                                      designId: found.id,
                                      designCode: found.designCode,
                                      designName: found.designName,
                                      imageUrl: found.imageUrl,
                                      unitPrice: found.defaultSellingPrice,
                                      materialCostPerPiece: found.defaultMaterialCost,
                                      karigorRateSnapshot: found.defaultKarigorRate,
                                      tailorRateSnapshot: found.defaultTailorRate,
                                      dressSize: found.availableSizes[0] || it.dressSize,
                                      pantSize: found.pantOptions[0] || it.pantSize,
                                    }
                                  : { ...it, designId: undefined }
                                : it
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      >
                        <option value="">Custom / Manual Entry</option>
                        {state.designs.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.designCode} — {d.designName} ({formatBdt(d.defaultSellingPrice)})
                          </option>
                        ))}
                      </select>
                      {!row.designId && (
                        <input
                          type="text"
                          value={row.designName}
                          onChange={(e) =>
                            setDraftItems((prev) => prev.map((it, i) => (i === idx ? { ...it, designName: e.target.value, designCode: it.designCode || 'CUSTOM' } : it)))
                          }
                          placeholder="Custom design name"
                          className="mt-1 w-full px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Qty</label>
                      <input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((it, i) => (i === idx ? { ...it, quantity: Math.max(1, Number(e.target.value) || 1) } : it)))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Dress Size</label>
                      <input
                        type="text"
                        value={row.dressSize}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((it, i) => (i === idx ? { ...it, dressSize: e.target.value } : it)))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Pant Option</label>
                      <input
                        type="text"
                        value={row.pantSize}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((it, i) => (i === idx ? { ...it, pantSize: e.target.value } : it)))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Unit Price (৳)</label>
                      <input
                        type="number"
                        min={0}
                        value={row.unitPrice}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((it, i) => (i === idx ? { ...it, unitPrice: Math.max(0, Number(e.target.value) || 0) } : it)))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] tabular-nums"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">Line Total</div>
                        <div className="font-bold tabular-nums">{formatBdt(row.quantity * row.unitPrice)}</div>
                      </div>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setDraftItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Manual Delivery Address, Payment & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">
                  Manual Delivery Address (Optional now — Required before Final Invoice)
                </label>
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House, Road, Block, Area, City (entered manually by staff)"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Delivery Zone</label>
                <select
                  value={deliveryZone}
                  onChange={(e) => setDeliveryZone(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="dhaka">Inside Dhaka (৳80)</option>
                  <option value="sub_dhaka">Sub Dhaka (৳100)</option>
                  <option value="outside">Outside Dhaka (৳150)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Discount (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Advance Paid (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={advanceAmount}
                  onChange={(e) => setAdvanceAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Expected Delivery</label>
                <input
                  type="date"
                  value={expectedDeliveryDate}
                  onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Special Note</label>
                <input
                  type="text"
                  value={specialNote}
                  onChange={(e) => setSpecialNote(e.target.value)}
                  placeholder="Neckline, sleeve, urgent note..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--admin-border)]">
              <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                <span>Subtotal: <strong>{formatBdt(draftSubtotal)}</strong></span>
                <span>Delivery: <strong>{formatBdt(draftZoneFee)}</strong></span>
                <span>Grand Total: <strong className="text-sm">{formatBdt(draftGrand)}</strong></span>
                <span className="text-pink-600 font-bold">Due: {formatBdt(draftDue)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingOrder}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {savingOrder ? 'Saving...' : editingOrder ? 'Save Changes' : 'Save Order to Book'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Google Sheet CSV / TSV Importer Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">Google Sheet Order Importer (CSV / TSV)</h3>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  Upload CSV or paste copied Google Sheet rows (SL, Date, Name, Phone No., Design Name, Qty, Dress Size, Pant, Total, Note).
                </p>
              </div>
              <button type="button" onClick={() => setImportModalOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose CSV File</span>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => handleParseImportText(String(reader.result || ''), f.name);
                      reader.readAsText(f);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    exportRowsToCsv(
                      'alvina-google-sheet-template.csv',
                      ['SL', 'Date', 'Name', 'Phone No.', 'Design Name', 'Qty', 'Dress Size', 'Pant', 'Total', 'Note'],
                      [
                        ['1', '2026-12-07', 'Nusrat Jahan', '01712345678', 'Denim koti A01 SBDN', '2', '40', 'Straight Pant', '8400', 'Urgent Friday delivery'],
                        ['2', '2026-12-07', 'Tasnim Akter', '01898765432', 'Velvet set Sea Green', '1', '38', 'Palazzo', '5400', 'Long sleeve'],
                      ]
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download Template
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleParseImportText(
                    `SL\tDate\tName\tPhone No.\tDesign Name\tQty\tDress Size\tPant\tTotal\tNote\n1\t2026-12-07\tNusrat Jahan\t01712345678\tDenim koti A01 SBDN\t2\t40\tStraight Pant\t8400\tFacebook Page order\n2\t2026-12-07\tSamira Rahman\t01911223344\tVelvet set Magenta A03 SBDN\t1\t38\tPalazzo\t5600\tConfirm address later`,
                    'sample_google_sheet.tsv'
                  )
                }
                className="text-pink-600 font-semibold hover:underline cursor-pointer"
              >
                Load Sample Sheet Rows
              </button>
            </div>

            <textarea
              rows={5}
              value={rawPasteText}
              onChange={(e) => handleParseImportText(e.target.value)}
              placeholder="Paste tab-separated rows directly from Google Sheets or comma-separated CSV..."
              className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-xs text-[var(--admin-text)]"
            />

            {parsedPreview.length > 0 && (
              <div className="border border-[var(--admin-border)] rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[var(--admin-surface-alt)] text-xs font-semibold flex items-center justify-between">
                  <span>Preview ({parsedPreview.length} rows parsed)</span>
                  <span className="text-[var(--admin-text-muted)]">
                    Valid: {parsedPreview.filter((r) => !r.error).length} · Errors: {parsedPreview.filter((r) => r.error).length}
                  </span>
                </div>
                <div className="max-h-56 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--admin-surface-alt)] text-[11px] uppercase text-[var(--admin-text-muted)]">
                      <tr>
                        <th className="px-2.5 py-1.5">#</th>
                        <th className="px-2.5 py-1.5">Name</th>
                        <th className="px-2.5 py-1.5">Phone</th>
                        <th className="px-2.5 py-1.5">Design</th>
                        <th className="px-2.5 py-1.5">Qty</th>
                        <th className="px-2.5 py-1.5">Total</th>
                        <th className="px-2.5 py-1.5">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {parsedPreview.map((r) => (
                        <tr key={r.rowNum}>
                          <td className="px-2.5 py-1.5 tabular-nums">{r.rowNum}</td>
                          <td className="px-2.5 py-1.5">{r.customerName}</td>
                          <td className="px-2.5 py-1.5 font-mono">{r.customerPhone}</td>
                          <td className="px-2.5 py-1.5">{r.designName}</td>
                          <td className="px-2.5 py-1.5 tabular-nums">{r.quantity}</td>
                          <td className="px-2.5 py-1.5 tabular-nums">{formatBdt(r.unitPrice * r.quantity)}</td>
                          <td className="px-2.5 py-1.5">
                            {r.error ? (
                              <span className="text-rose-600 font-semibold">{r.error}</span>
                            ) : r.duplicatePhone ? (
                              <span className="text-amber-600 font-semibold">Valid (Duplicate Phone Warning)</span>
                            ) : (
                              <span className="text-emerald-600 font-semibold inline-flex items-center gap-1"><Check className="w-3 h-3" /> Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {state.importLogs.length > 0 && (
              <div className="text-xs text-[var(--admin-text-muted)]">
                <div className="font-semibold mb-1">Recent Import Logs:</div>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {state.importLogs.slice(0, 5).map((log: CustomDressImportLog) => (
                    <div key={log.id} className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)]">
                      <span>{log.batchCode} · {log.fileName}</span>
                      <span className="tabular-nums">{log.importedCount}/{log.totalRows} imported · {log.skippedCount} skipped</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setImportModalOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer">
                Close
              </button>
              <button
                type="button"
                disabled={importing || parsedPreview.filter((r) => !r.error).length === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {importing ? 'Importing...' : `Import ${parsedPreview.filter((r) => !r.error).length} Valid Rows`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
