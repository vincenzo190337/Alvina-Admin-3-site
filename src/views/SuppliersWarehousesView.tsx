import React, { useState, useEffect, useMemo } from 'react';
import { Supplier, PurchaseOrder, Warehouse, Product, Store } from '../types';
import { Boxes, Building2, Plus, X, Phone, MapPin, PackageCheck, Edit2, Printer, Search, Store as StoreIcon, Warehouse as WarehouseIcon } from 'lucide-react';

interface SuppliersWarehousesViewProps {
  suppliers: Supplier[];
  purchases: PurchaseOrder[];
  warehouses: Warehouse[];
  stores?: Store[];
  products?: Product[];
  userRole?: string;
  onSaveSupplier: (s: Supplier) => void;
  onUpdateSupplier?: (s: Supplier) => void;
  onDeleteSupplier?: (id: number) => void;
  onSavePurchase: (po: PurchaseOrder) => void;
  onUpdatePurchase?: (po: PurchaseOrder) => void;
  onReceivePurchase?: (po: PurchaseOrder, productId: number, receivedQty: number) => void;
  onSaveWarehouse: (w: Warehouse) => void;
  onUpdateWarehouse?: (w: Warehouse) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  initialTab?: 'suppliers' | 'purchases' | 'warehouses';
  pageMode?: 'all' | 'locations' | 'suppliers' | 'purchases' | 'purchase_list' | 'receiving';
  lang?: 'en' | 'bn';
}

export const SuppliersWarehousesView: React.FC<SuppliersWarehousesViewProps> = ({
  suppliers,
  purchases,
  warehouses,
  stores = [],
  products = [],
  userRole = 'Admin',
  onSaveSupplier,
  onUpdateSupplier,
  onSavePurchase,
  onUpdatePurchase,
  onReceivePurchase,
  onSaveWarehouse,
  onUpdateWarehouse,
  onNotify,
  initialTab = 'suppliers',
  pageMode = 'all',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<'suppliers' | 'purchases' | 'warehouses'>(initialTab);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [locationTypeFilter, setLocationTypeFilter] = useState<'all' | 'warehouses' | 'showrooms'>('all');
  const [supplierSearch, setSupplierSearch] = useState('');
  const [poSearch, setPoSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState<'All' | 'Ordered' | 'In Transit' | 'Received'>('All');
  const [printPoTarget, setPrintPoTarget] = useState<PurchaseOrder | null>(null);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [isSupplierModal, setIsSupplierModal] = useState(false);
  const [isWarehouseModal, setIsWarehouseModal] = useState(false);
  const [isPoModal, setIsPoModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseOrder | null>(null);
  const [grnTarget, setGrnTarget] = useState<PurchaseOrder | null>(null);
  const [grnProductId, setGrnProductId] = useState<number>(products[0]?.id || 0);
  const [grnQty, setGrnQty] = useState<number>(10);

  const canSuperEdit = userRole === 'Admin' || userRole === 'Merchant' || userRole === 'Super Admin' || userRole === 'Inventory Manager' || userRole === 'Manager';

  // Supplier Form State
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<Supplier['category']>('Fabrics');
  const [address, setAddress] = useState('');

  // Warehouse Form State
  const [warehouseName, setWarehouseName] = useState('');
  const [warehouseType, setWarehouseType] = useState<Warehouse['type']>('Showroom Outlet');
  const [manager, setManager] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [location, setLocation] = useState('');

  // New PO Form State
  const [poSupplierId, setPoSupplierId] = useState<number>(suppliers[0]?.id || 0);
  const [poItemName, setPoItemName] = useState('');
  const [poQty, setPoQty] = useState<number>(20);
  const [poCost, setPoCost] = useState<number>(25000);
  const [poPaid, setPoPaid] = useState<number>(10000);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingSupplier(null);
        setEditingPurchase(null);
        setEditingWarehouse(null);
        setPrintPoTarget(null);
        setGrnTarget(null);
        setIsSupplierModal(false);
        setIsWarehouseModal(false);
        setIsPoModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredSuppliers = useMemo(() => {
    const q = supplierSearch.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        s.address.toLowerCase().includes(q)
    );
  }, [suppliers, supplierSearch]);

  const filteredPurchases = useMemo(() => {
    const q = poSearch.trim().toLowerCase();
    const base =
      pageMode === 'receiving' || poStatusFilter === 'All'
        ? purchases
        : purchases.filter((p) => p.status === poStatusFilter);
    if (!q) return base;
    return base.filter(
      (p) =>
        p.invoiceNo.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q) ||
        p.itemName.toLowerCase().includes(q)
    );
  }, [purchases, poStatusFilter, poSearch, pageMode]);

  const filteredWarehouses = useMemo(() => {
    if (locationTypeFilter === 'warehouses') {
      return warehouses.filter((w) => w.type !== 'Showroom Outlet');
    }
    if (locationTypeFilter === 'showrooms') {
      return warehouses.filter((w) => w.type === 'Showroom Outlet');
    }
    return warehouses;
  }, [warehouses, locationTypeFilter]);

  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !phone.trim()) {
      const msg = isBn ? 'সাপ্লায়ার কোম্পানি নাম ও ফোন নম্বর দিন।' : 'Supplier company name and phone are required.';
      setNotice({ type: 'error', text: msg });
      onNotify?.('error', msg);
      return;
    }
    const newSupp: Supplier = {
      id: Date.now(),
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim() || 'Supplier Representative',
      phone: phone.trim(),
      category,
      address: address.trim(),
      totalPurchased: 0,
      dueBalance: 0,
    };
    onSaveSupplier(newSupp);
    setNotice({ type: 'success', text: isBn ? 'নতুন সাপ্লায়ার সংরক্ষণ হয়েছে।' : 'Supplier added successfully.' });
    onNotify?.('success', isBn ? 'সাপ্লায়ার সংরক্ষণ হয়েছে।' : 'Supplier saved.');
    setIsSupplierModal(false);
    setCompanyName('');
    setPhone('');
  };

  const handleWarehouseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseName.trim() || !location.trim()) {
      const msg = isBn ? 'ওয়্যারহাউজ বা আউটলেটের নাম এবং ঠিকানা আবশ্যক।' : 'Warehouse or outlet name and location are required.';
      setNotice({ type: 'error', text: msg });
      onNotify?.('error', msg);
      return;
    }
    const newWh: Warehouse = {
      id: Date.now(),
      name: warehouseName.trim(),
      type: warehouseType,
      manager: manager.trim() || 'Store Incharge',
      phone: wPhone.trim() || '01956591199',
      location: location.trim(),
      totalItemStock: 50,
      status: 'Active',
    };
    onSaveWarehouse(newWh);
    setNotice({ type: 'success', text: isBn ? 'নতুন ওয়্যারহাউজ যোগ হয়েছে।' : 'Warehouse added successfully.' });
    onNotify?.('success', isBn ? 'ওয়্যারহাউজ সংরক্ষণ হয়েছে।' : 'Warehouse saved.');
    setIsWarehouseModal(false);
    setWarehouseName('');
    setLocation('');
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === poSupplierId) || suppliers[0];
    if (!poItemName.trim()) return;
    const newPo: PurchaseOrder = {
      id: Date.now(),
      supplierId: sup?.id || 0,
      supplierName: sup?.companyName || 'Direct Supplier',
      invoiceNo: `PO-${Date.now().toString().slice(-5)}`,
      date: new Date().toISOString().slice(0, 10),
      itemName: poItemName.trim(),
      quantity: Math.max(1, poQty),
      totalCost: Math.max(0, poCost),
      paidAmount: Math.max(0, poPaid),
      dueAmount: Math.max(0, poCost - poPaid),
      status: 'Ordered',
    };
    onSavePurchase(newPo);
    setIsPoModal(false);
    setPoItemName('');
    onNotify?.('success', isBn ? 'পারচেজ অর্ডার তৈরি হয়েছে।' : 'Purchase order created.');
  };

  const handleConfirmGrn = () => {
    if (!grnTarget || !grnProductId) return;
    if (grnTarget.status === 'Received') {
      const dupMsg = isBn
        ? `${grnTarget.invoiceNo} ইতোমধ্যে সম্পূর্ণ রিসিভ করা হয়েছে। ডুপ্লিকেট রিসিভ অনুমোদিত নয়।`
        : `${grnTarget.invoiceNo} has already been received. Duplicate stock receiving is prevented.`;
      setNotice({ type: 'error', text: dupMsg });
      onNotify?.('warning', dupMsg);
      setGrnTarget(null);
      return;
    }
    const updatedPo: PurchaseOrder = { ...grnTarget, status: 'Received' };
    if (onReceivePurchase) {
      onReceivePurchase(updatedPo, grnProductId, Math.max(1, grnQty));
    } else if (onUpdatePurchase) {
      onUpdatePurchase(updatedPo);
    } else {
      onSavePurchase(updatedPo);
    }
    setNotice({
      type: 'success',
      text: isBn
        ? `${grnTarget.invoiceNo} গ্রহণ ও স্টক (+${grnQty}) আপডেট হয়েছে।`
        : `${grnTarget.invoiceNo} received and product stock updated (+${grnQty}).`,
    });
    setGrnTarget(null);
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            notice.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-75 hover:opacity-100 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {tab === 'warehouses' ? (
              <Building2 className="w-5 h-5 text-[#60A5FA]" />
            ) : tab === 'purchases' ? (
              <PackageCheck className="w-5 h-5 text-[#60A5FA]" />
            ) : (
              <Boxes className="w-5 h-5 text-[#60A5FA]" />
            )}
            <span>
              {pageMode === 'receiving'
                ? isBn ? 'পারচেজ রিসিভিং (GRN)' : 'Purchase Receiving (GRN)'
                : pageMode === 'purchase_list'
                ? isBn ? 'পারচেজ তালিকা' : 'Purchase List'
                : pageMode === 'purchases'
                ? isBn ? 'পারচেজ অর্ডার' : 'Purchase Orders'
                : tab === 'purchases'
                ? isBn ? 'পারচেজ অর্ডার ও GRN রিসিভিং' : 'Purchase Orders & Goods Received (GRN)'
                : tab === 'warehouses'
                ? isBn ? 'লোকেশন (ওয়্যারহাউজ ও শোরুম)' : 'Locations (Warehouses & Showrooms)'
                : isBn ? 'সাপ্লায়ার ডিরেক্টরি' : 'Suppliers Directory'}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {tab === 'warehouses'
              ? isBn
                ? 'কেন্দ্রীয় ওয়্যারহাউজ ও শোরুম আউটলেট আলাদাভাবে পরিচালনা ও স্টক ট্র্যাকিং'
                : 'Manage warehouses and showrooms with distinct location types and stock capacities'
              : pageMode === 'receiving'
              ? isBn
                ? 'পারচেজ অর্ডারের বিপরীতে পণ্য গ্রহণ করুন — ডুপ্লিকেট রিসিভিং প্রতিরোধ সক্রিয়'
                : 'Verify and receive ordered purchase stock with duplicate receiving protection'
              : pageMode === 'purchase_list'
              ? isBn
                ? 'সকল পারচেজ অর্ডার, মোট ক্রয় মূল্য, পরিশোধ ও বাকি হিসাবের পূর্ণ তালিকা'
                : 'Complete purchase ledger with invoice search, payment status, and due tracking'
              : isBn
              ? 'ফ্যাব্রিক ও এক্সেসরিজ সাপ্লায়ার, পারচেজ অর্ডার এবং শোরুম স্টক হাব'
              : 'Manage fabric suppliers, purchase orders, GRN receiving, and storage locations'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {pageMode === 'all' && (
            <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setTab('suppliers')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'suppliers'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? 'সাপ্লায়ার' : 'Suppliers'} ({suppliers.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('purchases')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'purchases'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? 'পারচেজ ও GRN' : 'Purchase Orders'} ({purchases.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('warehouses')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  tab === 'warehouses'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? 'লোকেশন' : 'Locations'} ({warehouses.length})
              </button>
            </div>
          )}

          {tab === 'suppliers' && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={supplierSearch}
                  onChange={(e) => setSupplierSearch(e.target.value)}
                  placeholder={isBn ? 'সাপ্লায়ার খুঁজুন...' : 'Search suppliers...'}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setIsSupplierModal(!isSupplierModal)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'নতুন সাপ্লায়ার' : 'Add Supplier'}</span>
              </button>
            </div>
          )}
          {tab === 'purchases' && pageMode !== 'receiving' && (
            <button
              type="button"
              onClick={() => setIsPoModal(!isPoModal)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0F2342] text-white hover:bg-[#173461] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন PO তৈরি' : 'Create PO'}</span>
            </button>
          )}
          {tab === 'warehouses' && (
            <button
              type="button"
              onClick={() => setIsWarehouseModal(!isWarehouseModal)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন লোকেশন' : 'Add Location'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Create PO Form */}
      {isPoModal && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">{isBn ? 'নতুন পারচেজ অর্ডার তৈরি' : 'Create Purchase Order'}</h3>
            <button type="button" onClick={() => setIsPoModal(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleCreatePO} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'সাপ্লায়ার' : 'Supplier'}</label>
              <select
                value={poSupplierId}
                onChange={(e) => setPoSupplierId(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.companyName}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'আইটেম বিবরণ *' : 'Item Description *'}</label>
              <input
                required
                value={poItemName}
                onChange={(e) => setPoItemName(e.target.value)}
                placeholder="Cotton Block Print Lot"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পরিমাণ' : 'Qty'}</label>
              <input
                type="number"
                min={1}
                value={poQty}
                onChange={(e) => setPoQty(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'মোট খরচ (৳)' : 'Total Cost (৳)'}</label>
              <input
                type="number"
                min={0}
                value={poCost}
                onChange={(e) => setPoCost(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পরিশোধিত (৳)' : 'Paid Amount (৳)'}</label>
              <input
                type="number"
                min={0}
                value={poPaid}
                onChange={(e) => setPoPaid(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div className="sm:col-span-4 flex items-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
              >
                {isBn ? 'PO সংরক্ষণ করুন' : 'Create Purchase Order'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Supplier Modal */}
      {isSupplierModal && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">{isBn ? 'নতুন সাপ্লায়ার যুক্ত করুন' : 'Add New Supplier'}</h3>
            <button type="button" onClick={() => setIsSupplierModal(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSupplierSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] mb-1">কোম্পানি / মিলের নাম *</label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Narayanganj Silk Mill"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">যোগাযোগকারী ব্যক্তি</label>
              <input
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Manager / Owner Name"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">মোবাইল নম্বর *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">ক্যাটাগরি</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                <option value="Fabrics">Fabrics (কাপড় ও সুতা)</option>
                <option value="Zari & Accessories">Zari & Accessories (জরি, লেইস ও বোতাম)</option>
                <option value="Packaging Bags">Packaging Bags (ব্যাগ ও কার্টন)</option>
                <option value="Stitching Unit">Stitching Unit (সেলাই ও দর্জি কারখানা)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[var(--admin-text)] mb-1">ঠিকানা</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Tanbazar, Narayanganj / Islampur, Dhaka"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="col-span-full pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              >
                সাপ্লায়ার সেভ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Warehouse Modal */}
      {isWarehouseModal && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">নতুন আউটলেট বা ওয়্যারহাউজ</h3>
            <button onClick={() => setIsWarehouseModal(false)} className="text-[var(--admin-text-muted)]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleWarehouseSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] mb-1">শাখার নাম *</label>
              <input
                required
                value={warehouseName}
                onChange={(e) => setWarehouseName(e.target.value)}
                placeholder="Dhanmondi Branch"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">টাইপ</label>
              <select
                value={warehouseType}
                onChange={(e) => setWarehouseType(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                <option value="Showroom Outlet">Showroom Outlet (শোরুম শাখা)</option>
                <option value="Central Hub">Central Hub (প্রধান হাব)</option>
                <option value="Sorting Warehouse">Sorting Warehouse (ডেলিভারি গুদাম)</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">ম্যানেজার / ইনচার্জ</label>
              <input
                value={manager}
                onChange={(e) => setManager(e.target.value)}
                placeholder="Incharge Name"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">ফোন নম্বর</label>
              <input
                value={wPhone}
                onChange={(e) => setWPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[var(--admin-text)] mb-1">ঠিকানা / লোকেশন *</label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Shimanto Square, Road 2, Dhanmondi, Dhaka"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="col-span-full pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              >
                শাখা সেভ করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Content depending on tab */}
      {tab === 'suppliers' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Company / Mill</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Contact Person & Phone</th>
                  <th className="py-2.5 px-3">Address</th>
                  <th className="py-2.5 px-3">Total Purchased</th>
                  <th className="py-2.5 px-3">Due Balance</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredSuppliers.map((s) => {
                    const poCount = purchases.filter((p) => p.supplierId === s.id || p.supplierName === s.companyName).length;
                    return (
                      <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[var(--admin-text)]">{s.companyName}</div>
                          <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{poCount} PO(s)</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-medium">
                            {s.category}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[var(--admin-soft-text)]">
                          <div>{s.contactPerson}</div>
                          <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{s.phone}</div>
                        </td>
                        <td className="py-3 px-3 text-[var(--admin-text-muted)] max-w-xs truncate">{s.address}</td>
                        <td className="py-3 px-3 font-mono font-semibold text-[var(--admin-text)] tabular-nums">
                          ৳{s.totalPurchased.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[var(--admin-error-text)] tabular-nums">
                          {s.dueBalance > 0 ? `৳${s.dueBalance.toLocaleString()}` : 'Cleared'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {canSuperEdit && (
                            <button
                              type="button"
                              onClick={() => setEditingSupplier({ ...s })}
                              className="px-2.5 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] hover:bg-[#0F2342] hover:text-white font-semibold text-[11px] transition-all cursor-pointer inline-flex items-center gap-1"
                              title={isBn ? 'এডিট সাপ্লায়ার' : 'Edit Supplier'}
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>{isBn ? 'এডিট' : 'Edit'}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'purchases' && (
        <div className="space-y-5">
          {pageMode === 'purchase_list' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট পারচেজ' : 'Total Purchase Orders'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
                  {purchases.length}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট ক্রয় মূল্য' : 'Total Purchase Value'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#60A5FA] mt-1">
                  ৳{purchases.reduce((s, p) => s + Number(p.totalCost || 0), 0).toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট পরিশোধিত' : 'Total Paid'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-emerald-500 mt-1">
                  ৳{purchases.reduce((s, p) => s + Number(p.paidAmount || 0), 0).toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট বাকি' : 'Total Payable Due'}</div>
                <div className="text-xl font-bold font-mono tabular-nums text-rose-500 mt-1">
                  ৳{purchases.reduce((s, p) => s + Number(p.dueAmount || 0), 0).toLocaleString()}
                </div>
              </div>
            </div>
          )}

          {/* Purchase Orders & GRN */}
          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {pageMode === 'receiving'
                  ? isBn ? 'স্টক রিসিভিং কিউ ও ইতিহাস (GRN)' : 'Purchase Stock Receiving Queue & History (GRN)'
                  : pageMode === 'purchase_list'
                  ? isBn ? 'সম্পূর্ণ পারচেজ তালিকা' : 'Complete Purchase List'
                  : isBn ? 'পারচেজ অর্ডার তালিকা' : 'Purchase Orders'}
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={poSearch}
                    onChange={(e) => setPoSearch(e.target.value)}
                    placeholder={isBn ? 'PO, সাপ্লায়ার বা আইটেম...' : 'Search PO, supplier, item...'}
                    className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-48"
                  />
                </div>
                {pageMode !== 'receiving' && (
                  <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-[11px]">
                    {(['All', 'Ordered', 'In Transit', 'Received'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPoStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                          poStatusFilter === st
                            ? 'bg-[#0F2342] text-white'
                            : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                )}
                <span className="text-xs font-mono text-[var(--admin-text-muted)] tabular-nums">
                  {purchases.filter((p) => p.status !== 'Received').length} {isBn ? 'টি গ্রহণ বাকি' : 'Pending GRN'}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2.5 px-3">Invoice No</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Supplier</th>
                    <th className="py-2.5 px-3">Item Purchased</th>
                    <th className="py-2.5 px-3">Qty</th>
                    <th className="py-2.5 px-3">Total Cost</th>
                    <th className="py-2.5 px-3">Paid / Due</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredPurchases.map((po) => (
                    <tr key={po.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3 font-mono font-bold text-[var(--admin-text)]">{po.invoiceNo}</td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{po.date}</td>
                      <td className="py-3 px-3 text-[var(--admin-text)]">{po.supplierName}</td>
                      <td className="py-3 px-3 text-[var(--admin-text)]">{po.itemName}</td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[var(--admin-text)]">{po.quantity} pcs</td>
                      <td className="py-3 px-3 font-mono font-bold text-[#60A5FA] tabular-nums">
                        ৳{po.totalCost.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] tabular-nums">
                        <span className="text-[#36c98b]">Paid: ৳{po.paidAmount}</span>
                        {po.dueAmount > 0 && (
                          <span className="text-[var(--admin-error-text)] block">Due: ৳{po.dueAmount}</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-[var(--admin-border)] font-semibold">
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {po.status !== 'Received' ? (
                            products.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setGrnTarget(po);
                                  setGrnQty(po.quantity || 10);
                                  setGrnProductId(products[0]?.id || 0);
                                }}
                                className="px-2.5 py-1 rounded bg-[#0F2342] text-white font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <PackageCheck className="w-3 h-3" />
                                <span>{isBn ? 'রিসিভ GRN' : 'Receive GRN'}</span>
                              </button>
                            )
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] text-[10px] font-semibold">
                              {isBn ? 'রিসিভ সম্পন্ন' : 'Already Received'}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setPrintPoTarget(po)}
                            className="p-1.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                            title={isBn ? 'PO প্রিন্ট' : 'Print PO'}
                          >
                            <Printer className="w-3 h-3" />
                          </button>
                          {canSuperEdit && (
                            <button
                              type="button"
                              onClick={() => setEditingPurchase({ ...po })}
                              className="px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] hover:bg-[#0F2342] hover:text-white font-semibold text-[11px] transition-all cursor-pointer"
                            >
                              {isBn ? 'এডিট' : 'Edit'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'warehouses' && (
        <div className="space-y-4">
          {/* Locations Filter Bar (All Locations / Warehouses / Showrooms) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
              <button
                type="button"
                onClick={() => setLocationTypeFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                  locationTypeFilter === 'all'
                    ? 'bg-[#0F2342] text-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? 'সকল লোকেশন' : 'All Locations'} ({warehouses.length})
              </button>
              <button
                type="button"
                onClick={() => setLocationTypeFilter('warehouses')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                  locationTypeFilter === 'warehouses'
                    ? 'bg-[#0F2342] text-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <WarehouseIcon className="w-3.5 h-3.5" />
                <span>{isBn ? 'ওয়্যারহাউজ' : 'Warehouses'} ({warehouses.filter((w) => w.type !== 'Showroom Outlet').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setLocationTypeFilter('showrooms')}
                className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
                  locationTypeFilter === 'showrooms'
                    ? 'bg-[#0F2342] text-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <StoreIcon className="w-3.5 h-3.5" />
                <span>{isBn ? 'শোরুম' : 'Showrooms'} ({warehouses.filter((w) => w.type === 'Showroom Outlet').length})</span>
              </button>
            </div>
            {stores.length > 0 && (
              <span className="text-xs font-mono text-[var(--admin-text-muted)]">
                {stores.length} {isBn ? 'টি স্টোরফ্রন্ট / POS আউটলেট সংযুক্ত' : 'registered POS/Store outlets'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredWarehouses.map((w) => (
              <div
                key={w.id}
                className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-[var(--admin-text)] text-sm">{w.name}</h4>
                    <button
                      type="button"
                      onClick={() => {
                        const updated: Warehouse = {
                          ...w,
                          status: w.status === 'Active' ? 'Maintenance' : 'Active',
                        };
                        if (onUpdateWarehouse) onUpdateWarehouse(updated);
                        else onSaveWarehouse(updated);
                      }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-[var(--admin-border)] cursor-pointer"
                      title={isBn ? 'স্ট্যাটাস পরিবর্তন করুন' : 'Toggle status'}
                    >
                      {w.status}
                    </button>
                  </div>
                  <div className="text-[11px] text-[#60A5FA] font-semibold mt-1 inline-flex items-center gap-1">
                    {w.type === 'Showroom Outlet' ? <StoreIcon className="w-3 h-3" /> : <WarehouseIcon className="w-3 h-3" />}
                    <span>{w.type}</span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-[var(--admin-text-muted)]">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                      <span className="text-[var(--admin-text)]">{w.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                      <span>
                        {w.manager} ({w.phone})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--admin-border)] flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[var(--admin-text-muted)] block">{isBn ? 'মজুদ ক্ষমতা' : 'Stock Capacity'}</span>
                    <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums text-sm">
                      {w.totalItemStock} pcs
                    </span>
                  </div>
                  {canSuperEdit && (
                    <button
                      type="button"
                      onClick={() => setEditingWarehouse({ ...w })}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[#0F2342] hover:text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>{isBn ? 'এডিট' : 'Edit'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Warehouse / Location Modal */}
      {editingWarehouse && (
        <div
          onClick={() => setEditingWarehouse(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'লোকেশন এডিট' : 'Edit Location'} ({editingWarehouse.name})
              </h3>
              <button type="button" onClick={() => setEditingWarehouse(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'লোকেশন নাম' : 'Location Name'}</label>
                <input
                  value={editingWarehouse.name}
                  onChange={(e) => setEditingWarehouse({ ...editingWarehouse, name: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ধরন' : 'Location Type'}</label>
                  <select
                    value={editingWarehouse.type}
                    onChange={(e) => setEditingWarehouse({ ...editingWarehouse, type: e.target.value as Warehouse['type'] })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Central Hub">Central Hub (Warehouse)</option>
                    <option value="Sorting Warehouse">Sorting Warehouse</option>
                    <option value="Showroom Outlet">Showroom Outlet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'স্ট্যাটাস' : 'Status'}</label>
                  <select
                    value={editingWarehouse.status}
                    onChange={(e) => setEditingWarehouse({ ...editingWarehouse, status: e.target.value as Warehouse['status'] })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ম্যানেজার' : 'Manager'}</label>
                  <input
                    value={editingWarehouse.manager}
                    onChange={(e) => setEditingWarehouse({ ...editingWarehouse, manager: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফোন' : 'Phone'}</label>
                  <input
                    value={editingWarehouse.phone}
                    onChange={(e) => setEditingWarehouse({ ...editingWarehouse, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ঠিকানা' : 'Address'}</label>
                <input
                  value={editingWarehouse.location}
                  onChange={(e) => setEditingWarehouse({ ...editingWarehouse, location: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button type="button" onClick={() => setEditingWarehouse(null)} className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] cursor-pointer">
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateWarehouse) onUpdateWarehouse(editingWarehouse);
                    else onSaveWarehouse(editingWarehouse);
                    setEditingWarehouse(null);
                    onNotify?.('success', isBn ? 'লোকেশন আপডেট হয়েছে।' : 'Location updated.');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white font-bold cursor-pointer"
                >
                  {isBn ? 'সেভ করুন' : 'Save Location'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable PO Summary Modal */}
      {printPoTarget && (
        <div
          onClick={() => setPrintPoTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                Purchase Order — {printPoTarget.invoiceNo}
              </h3>
              <button type="button" onClick={() => setPrintPoTarget(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-[var(--admin-text)]">
              <div className="flex justify-between"><span>Supplier:</span><strong>{printPoTarget.supplierName}</strong></div>
              <div className="flex justify-between"><span>Date:</span><span className="font-mono">{printPoTarget.date}</span></div>
              <div className="flex justify-between"><span>Item:</span><span>{printPoTarget.itemName}</span></div>
              <div className="flex justify-between"><span>Quantity:</span><span className="font-mono">{printPoTarget.quantity} pcs</span></div>
              <div className="flex justify-between"><span>Total Cost:</span><strong className="font-mono">৳{printPoTarget.totalCost.toLocaleString()}</strong></div>
              <div className="flex justify-between"><span>Paid / Due:</span><span className="font-mono">৳{printPoTarget.paidAmount.toLocaleString()} / ৳{printPoTarget.dueAmount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span>Status:</span><strong>{printPoTarget.status}</strong></div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setPrintPoTarget(null)} className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] cursor-pointer">
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isBn ? 'প্রিন্ট করুন' : 'Print'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GRN Stock Receive Modal */}
      {grnTarget && (
        <div
          onClick={() => setGrnTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-emerald-500/40 rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-emerald-400" />
                <span>{isBn ? `GRN গ্রহণ — ${grnTarget.invoiceNo}` : `Receive Goods (GRN) — ${grnTarget.invoiceNo}`}</span>
              </h3>
              <button type="button" onClick={() => setGrnTarget(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কোন পণ্যের স্টকে যোগ হবে *' : 'Map to Catalog Product *'}</label>
                <select
                  value={grnProductId}
                  onChange={(e) => setGrnProductId(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (SKU: {p.sku} · Stock: {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'প্রাপ্ত পরিমাণ (পিস)' : 'Received Quantity (pcs)'}</label>
                <input
                  type="number"
                  min={1}
                  value={grnQty}
                  onChange={(e) => setGrnQty(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setGrnTarget(null)} className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] cursor-pointer">
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmGrn}
                className="px-5 py-2 rounded-xl bg-emerald-500 text-[var(--admin-success-text)] font-bold hover:bg-emerald-400 cursor-pointer"
              >
                {isBn ? 'স্টক যোগ করুন' : 'Confirm Receive'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Edit Supplier Modal */}
      {editingSupplier && (
        <div
          onClick={() => setEditingSupplier(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">{isBn ? 'সাপ্লায়ার এডিট' : 'Edit Supplier'} ({editingSupplier.companyName})</h3>
              <button type="button" onClick={() => setEditingSupplier(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">কোম্পানির নাম</label>
                <input
                  value={editingSupplier.companyName}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, companyName: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">যোগাযোগ ব্যক্তি</label>
                  <input
                    value={editingSupplier.contactPerson}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">ফোন</label>
                  <input
                    value={editingSupplier.phone}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">মোট কেনা (৳)</label>
                  <input
                    type="number"
                    value={editingSupplier.totalPurchased}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, totalPurchased: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">বাকি (৳)</label>
                  <input
                    type="number"
                    value={editingSupplier.dueBalance}
                    onChange={(e) => setEditingSupplier({ ...editingSupplier, dueBalance: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">ঠিকানা</label>
                <input
                  value={editingSupplier.address}
                  onChange={(e) => setEditingSupplier({ ...editingSupplier, address: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingSupplier(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateSupplier) onUpdateSupplier(editingSupplier);
                    else onSaveSupplier(editingSupplier);
                    setEditingSupplier(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  আপডেট সংরক্ষণ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Super Edit Purchase Modal */}
      {editingPurchase && (
        <div
          onClick={() => setEditingPurchase(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">{isBn ? 'পারচেজ ইনভয়েস এডিট' : 'Edit Purchase Invoice'} ({editingPurchase.invoiceNo})</h3>
              <button type="button" onClick={() => setEditingPurchase(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">আইটেম বিবরণ</label>
                  <input
                    value={editingPurchase.itemName}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, itemName: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">সাপ্লায়ার নাম</label>
                  <input
                    value={editingPurchase.supplierName}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, supplierName: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">মোট খরচ (৳)</label>
                  <input
                    type="number"
                    value={editingPurchase.totalCost}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, totalCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">পরিশোধ (৳)</label>
                  <input
                    type="number"
                    value={editingPurchase.paidAmount}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, paidAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">বাকি (৳)</label>
                  <input
                    type="number"
                    value={editingPurchase.dueAmount}
                    onChange={(e) => setEditingPurchase({ ...editingPurchase, dueAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">স্ট্যাটাস</label>
                <select
                  value={editingPurchase.status}
                  onChange={(e) => setEditingPurchase({ ...editingPurchase, status: e.target.value as any })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Received">Received (মাল বুঝে পেয়েছি)</option>
                  <option value="In Transit">In Transit (পথে রয়েছে)</option>
                  <option value="Ordered">Ordered (অর্ডার করা হয়েছে)</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingPurchase(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdatePurchase) onUpdatePurchase(editingPurchase);
                    else onSavePurchase(editingPurchase);
                    setEditingPurchase(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  আপডেট সংরক্ষণ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
