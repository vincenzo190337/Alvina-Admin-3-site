import React, { useState } from 'react';
import { PreOrder, ALL_SIZES } from '../types';
import {
  Clock,
  Plus,
  Edit2,
  Trash2,
  X,
  Store,
  Globe,
  ArrowRight,
  Search,
  Sparkles,
  Phone,
  Calendar,
} from 'lucide-react';

interface PreOrdersViewProps {
  preorders: PreOrder[];
  userRole?: string;
  lang?: 'en' | 'bn';
  onSavePreorder: (po: PreOrder) => void;
  onDeletePreorder: (id: number) => void;
  onConvertToRegularOrder?: (po: PreOrder) => void;
}

export const PreOrdersView: React.FC<PreOrdersViewProps> = ({
  preorders,
  userRole = 'Admin',
  lang = 'en',
  onSavePreorder,
  onDeletePreorder,
  onConvertToRegularOrder,
}) => {
  const isBn = lang === 'bn';
  const [filterChannel, setFilterChannel] = useState<
    'All' | 'Showroom Preorder' | 'Website Preorder' | 'Page Preorder' | 'Online Preorder'
  >('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPreorder, setEditingPreorder] = useState<PreOrder | null>(null);

  // Form State
  const [type, setType] = useState<
    'Showroom Preorder' | 'Website Preorder' | 'Page Preorder' | 'Online Preorder' | 'Manual Preorder'
  >('Showroom Preorder');
  const [category, setCategory] = useState('Anarkali');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [productName, setProductName] = useState('');
  const [design, setDesign] = useState('');
  const [dressFabric, setDressFabric] = useState('Cotton');
  const [size, setSize] = useState('38');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState('');
  const [advancePaid, setAdvancePaid] = useState<number>(1000);
  const [totalPrice, setTotalPrice] = useState<number>(3500);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFormOpen) setIsFormOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFormOpen]);

  const canSuperEdit = userRole === 'Super Admin' || userRole === 'Admin' || userRole === 'Merchant';

  const filteredPreorders = preorders.filter((p) => {
    let matchesChannel = filterChannel === 'All';
    if (!matchesChannel) {
      if (filterChannel === 'Showroom Preorder') {
        matchesChannel = p.type === 'Showroom Preorder';
      } else if (filterChannel === 'Website Preorder') {
        matchesChannel = p.type === 'Website Preorder' || (p.type === 'Online Preorder' && !p.note?.includes('Facebook'));
      } else if (filterChannel === 'Page Preorder') {
        matchesChannel = p.type === 'Page Preorder' || (p.type === 'Online Preorder' && Boolean(p.note?.includes('Facebook')));
      }
    }
    const matchesSearch =
      p.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.phone.includes(searchTerm) ||
      p.productName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesChannel && matchesSearch;
  });

  const handleOpenAdd = () => {
    setEditingPreorder(null);
    setType('Showroom Preorder');
    setCategory('Anarkali');
    setCustomer('');
    setPhone('');
    setCustomerAddress('');
    setProductName('');
    setDesign('');
    setDressFabric('Cotton');
    setSize('38');
    setBookingDate(new Date().toISOString().slice(0, 10));
    setExpectedDate(new Date(Date.now() + 86400000 * 10).toISOString().slice(0, 10));
    setAdvancePaid(1000);
    setTotalPrice(3500);
    setNote('');
    setIsFormOpen(true);
  };

  const handleOpenSuperEdit = (po: PreOrder) => {
    setEditingPreorder(po);
    setType(po.type || 'Showroom Preorder');
    setCategory(po.category || 'Anarkali');
    setCustomer(po.customer);
    setPhone(po.phone);
    setCustomerAddress(po.customerAddress || '');
    setProductName(po.productName);
    setDesign(po.design || '');
    setDressFabric(po.dressFabric || 'Cotton');
    setSize(po.size || '38');
    setBookingDate(po.bookingDate || new Date().toISOString().slice(0, 10));
    setExpectedDate(po.expectedDate);
    setAdvancePaid(po.advancePaid);
    setTotalPrice(po.totalPrice);
    setNote(po.note || '');
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.trim() || !phone.trim() || !productName.trim()) {
      setFormError(isBn ? 'গ্রাহকের নাম, ফোন ও প্রোডাক্টের নাম আবশ্যক।' : 'Customer name, phone number, and product name are required.');
      return;
    }
    setFormError(null);

    const safeAdvance = Math.max(0, advancePaid);
    const safeTotal = Math.max(0, totalPrice);

    const item: PreOrder = {
      id: editingPreorder ? editingPreorder.id : Date.now(),
      type,
      category: category.trim() || 'General',
      customer: customer.trim(),
      phone: phone.trim(),
      customerAddress: customerAddress.trim() || undefined,
      productName: productName.trim(),
      design: design.trim() || undefined,
      dressFabric: dressFabric.trim(),
      size,
      bookingDate: bookingDate || new Date().toISOString().slice(0, 10),
      expectedDate: expectedDate || new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 10),
      advancePaid: safeAdvance,
      totalPrice: safeTotal,
      dueAmount: Math.max(0, safeTotal - safeAdvance),
      status: editingPreorder ? editingPreorder.status : 'Awaiting Stock',
      note: note.trim() || undefined,
    };

    onSavePreorder(item);
    setIsFormOpen(false);
    setEditingPreorder(null);
  };

  const handleConvertToOrder = (po: PreOrder) => {
    if (onConvertToRegularOrder) {
      onConvertToRegularOrder(po);
    } else {
      setStatusNotice(isBn ? `প্রি-অর্ডার #${po.id} মূল অর্ডার লিস্টে পাঠানো হয়েছে।` : `Pre-Order #${po.id} sent to main Order List.`);
      setTimeout(() => setStatusNotice(null), 5000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
            <span>{isBn ? 'প্রি-অর্ডার ও ব্যাকঅর্ডার ট্র্যাকিং' : 'Pre-Orders & Backorders Tracking'}</span>
          </h2>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white keep-white hover:bg-[#173461] active:bg-[#0A1830] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isBn ? 'নতুন প্রি-অর্ডার' : 'New Pre-Order'}</span>
        </button>
      </div>

      {statusNotice && (
        <div className="p-3 rounded-xl bg-[var(--admin-success-bg)] border border-[var(--admin-success-border)] text-[var(--admin-success-text)] text-xs flex items-center justify-between">
          <span>{statusNotice}</span>
          <button type="button" onClick={() => setStatusNotice(null)} className="text-[var(--admin-success-text)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Channel Tabs */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] overflow-x-auto gap-1">
          <button
            onClick={() => setFilterChannel('All')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              filterChannel === 'All' ? 'bg-[#0F2342] text-white keep-white font-bold' : 'text-[var(--admin-text)]'
            }`}
          >
            {isBn ? `সব (${preorders.length})` : `All Pre-Orders (${preorders.length})`}
          </button>
          <button
            onClick={() => setFilterChannel('Showroom Preorder')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              filterChannel === 'Showroom Preorder'
                ? 'bg-[#0F2342] text-white keep-white font-bold'
                : 'text-[var(--admin-text)]'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>{isBn ? 'শোরুম' : 'Showroom'} ({preorders.filter((p) => p.type === 'Showroom Preorder').length})</span>
          </button>
          <button
            onClick={() => setFilterChannel('Website Preorder')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              filterChannel === 'Website Preorder'
                ? 'bg-[#0F2342] text-white keep-white font-bold'
                : 'text-[var(--admin-text)]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isBn ? 'ওয়েবসাইট' : 'Website'} ({preorders.filter((p) => p.type === 'Website Preorder' || (p.type === 'Online Preorder' && !p.note?.includes('Facebook'))).length})</span>
          </button>
          <button
            onClick={() => setFilterChannel('Page Preorder')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
              filterChannel === 'Page Preorder'
                ? 'bg-[#0F2342] text-white keep-white font-bold'
                : 'text-[var(--admin-text)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? 'পেইজ' : 'Page'} ({preorders.filter((p) => p.type === 'Page Preorder' || (p.type === 'Online Preorder' && p.note?.includes('Facebook'))).length})</span>
          </button>
        </div>

        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isBn ? 'কাস্টমার, ফোন বা ড্রেস দিয়ে খুঁজুন...' : 'Search customer, phone or product...'}
            className="w-full pl-9 pr-3 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#0F2342]"
          />
        </div>
      </div>

      {/* Preorders Table */}
      <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-3 px-4 font-semibold">{isBn ? 'চ্যানেল ও আইডি' : 'Channel & ID'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'কাস্টমার ও ফোন' : 'Customer & Phone'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'ক্যাটাগরি, পণ্য ও ডিজাইন' : 'Category, Product & Design'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'সাইজ' : 'Size'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'বুকিং ও সম্ভাব্য তারিখ' : 'Booking & Expected Date'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'মোট / অগ্রিম / বাকি' : 'Total / Advance / Due'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="py-3 px-4 font-semibold text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredPreorders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো প্রি-অর্ডার পাওয়া যায়নি।' : 'No pre-orders found.'}
                  </td>
                </tr>
              ) : (
                filteredPreorders.map((po, index) => {
                  const due = Math.max(0, po.totalPrice - po.advancePaid);
                  return (
                    <tr key={`preorder-${po.id}-${index}`} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${
                            po.type === 'Online Preorder' || po.type === 'Website Preorder'
                              ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border border-[var(--admin-info-border)]'
                              : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]'
                          }`}
                        >
                          {po.type === 'Online Preorder' || po.type === 'Website Preorder' ? <Globe className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                          <span>{po.type || 'Showroom Preorder'}</span>
                        </span>
                        <div className="font-mono text-[10px] text-[var(--admin-text-muted)] mt-0.5">#{po.id}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-[var(--admin-text)]">{po.customer}</div>
                        <div className="text-[11px] text-[#0F2342] dark:text-[#60A5FA] font-mono flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" />
                          <span>{po.phone}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-[var(--admin-soft-text)]">{po.productName}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">
                          {po.category ? `${po.category}` : ''}
                          {po.design ? ` · Design: ${po.design}` : ''}
                          {po.dressFabric ? ` · Fabric: ${po.dressFabric}` : ''}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-mono font-bold">
                          {po.size}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono text-[var(--admin-text-muted)]">
                        {po.bookingDate && <div className="text-[10px]">Booked: {po.bookingDate}</div>}
                        <div className="flex items-center gap-1 text-[var(--admin-text)]">
                          <Calendar className="w-3 h-3 text-[#0F2342] dark:text-[#60A5FA]" />
                          <span>{po.expectedDate}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="text-[var(--admin-text)] font-bold">৳{po.totalPrice}</div>
                        <div className="text-emerald-600 dark:text-emerald-400 text-[11px]">{isBn ? 'অগ্রিম:' : 'Adv:'} ৳{po.advancePaid}</div>
                        <div className="text-amber-600 dark:text-amber-400 text-[11px] font-bold">{isBn ? 'বাকি:' : 'Due:'} ৳{due}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            po.status === 'Ready to Dispatch'
                              ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                              : po.status === 'Stock Received'
                              ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)]'
                              : 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)]'
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleConvertToOrder(po)}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] hover:bg-emerald-600 hover:text-white font-bold text-[11px] flex items-center gap-1 border border-[var(--admin-success-border)] transition-all cursor-pointer"
                            title={isBn ? 'অর্ডার লিস্টে পাঠান' : 'Convert to Pending Order'}
                          >
                            <ArrowRight className="w-3 h-3" />
                            <span>{isBn ? 'অর্ডার লিস্টে পাঠান' : 'To Order List'}</span>
                          </button>

                          {canSuperEdit && (
                            <button
                              onClick={() => handleOpenSuperEdit(po)}
                              className="px-2 py-1 rounded-lg bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] hover:bg-[#0F2342] hover:text-white font-semibold text-[11px] flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>{isBn ? 'এডিট' : 'Edit'}</span>
                            </button>
                          )}

                          <button
                            onClick={() => onDeletePreorder(po.id)}
                            className="p-1 rounded text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] cursor-pointer"
                            title={isBn ? 'ডিলিট' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Super Edit Modal */}
      {isFormOpen && (
        <div
          onClick={() => setIsFormOpen(false)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                <span>{editingPreorder ? (isBn ? 'প্রি-অর্ডার এডিট' : 'Edit Pre-Order') : (isBn ? 'নতুন প্রি-অর্ডার' : 'New Pre-Order Booking')}</span>
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-[var(--admin-error-text)] text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'চ্যানেল' : 'Pre-Order Channel'}</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('Showroom Preorder')}
                    className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                      type === 'Showroom Preorder'
                        ? 'bg-[#0F2342] text-white keep-white font-bold border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Showroom</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('Website Preorder')}
                    className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                      type === 'Website Preorder'
                        ? 'bg-[#0F2342] text-white keep-white font-bold border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Website</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setType('Page Preorder')}
                    className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 border transition-all cursor-pointer ${
                      type === 'Page Preorder'
                        ? 'bg-[#0F2342] text-white keep-white font-bold border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Page / Manual</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কাস্টমার নাম *' : 'Customer Name *'}</label>
                  <input
                    required
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    placeholder="Lamia Tabassum"
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফোন নম্বর *' : 'Phone Number *'}</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ঠিকানা' : 'Delivery Address'}</label>
                <input
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder={isBn ? 'বাড়ি, রোড, এলাকা, ঢাকা...' : 'House, Road, Area, City...'}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ক্যাটাগরি' : 'Category'}</label>
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Anarkali / Kurti / Gown"
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'প্রোডাক্টের নাম *' : 'Product Name *'}</label>
                  <input
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Royal Flared Anarkali Gown"
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ডিজাইন' : 'Design'}</label>
                  <input
                    value={design}
                    onChange={(e) => setDesign(e.target.value)}
                    placeholder="Embroidered / Handwork"
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফেব্রিক' : 'Fabric'}</label>
                  <input
                    value={dressFabric}
                    onChange={(e) => setDressFabric(e.target.value)}
                    placeholder="Cotton / Muslin / Georgette"
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">
                  {isBn ? 'সাইজ (৩৬-৫৬) *' : 'Size (36-56) *'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSize(sz)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                        size === sz
                          ? 'bg-[#0F2342] text-white keep-white'
                          : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSize('Unstitched')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      size === 'Unstitched'
                        ? 'bg-[#0F2342] text-white keep-white'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]'
                    }`}
                  >
                    {isBn ? 'আনস্টিচড' : 'Unstitched'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'মোট মূল্য (৳)' : 'Total Price (৳)'}</label>
                  <input
                    type="number"
                    min={0}
                    value={totalPrice}
                    onChange={(e) => setTotalPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'অগ্রিম (৳)' : 'Advance (৳)'}</label>
                  <input
                    type="number"
                    min={0}
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'বাকি (৳)' : 'Due (Live)'}</label>
                  <div className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-amber-600 dark:text-amber-400 font-mono font-bold">
                    ৳{Math.max(0, totalPrice - advancePaid)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'বুকিং তারিখ' : 'Booking Date'}</label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'সম্ভাব্য তারিখ' : 'Expected Date'}</label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'নোট' : 'Note'}</label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={isBn ? 'কাস্টমাইজেশন বা নির্দেশাবলী...' : 'Customization notes...'}
                  className="w-full p-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold hover:bg-[#173461] active:bg-[#0A1830] cursor-pointer"
                >
                  {editingPreorder ? (isBn ? 'আপডেট সেভ করুন' : 'Update Pre-Order') : (isBn ? 'প্রি-অর্ডার সংরক্ষণ' : 'Save Pre-Order')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
