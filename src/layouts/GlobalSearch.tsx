/**
 * ALVINA ERP - GLOBAL SEARCH PALETTE
 * Searches across Orders, Products, Customers, Invoices, Staff, Consignments and Suppliers.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Package,
  ShoppingBag,
  Users,
  Truck,
  ArrowRight,
  ShieldCheck,
  Building2,
  Receipt,
} from 'lucide-react';
import { Product, Order, Customer, StaffMember } from '../types';

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (pageId: string) => void;
  products: Product[];
  orders: Order[];
  customers?: Customer[];
  staff?: StaffMember[];
  lang?: 'en' | 'bn';
}

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'order' | 'product' | 'customer' | 'staff' | 'consignment';
  targetPage: string;
  badge?: string;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  isOpen,
  onClose,
  onNavigate,
  products,
  orders,
  customers = [],
  staff = [],
  lang = 'en',
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  let results: SearchResultItem[] = [];

  const isBn = lang === 'bn';

  if (q.length > 0) {
    // 1. Orders
    orders.forEach((o) => {
      const matchNumber = String(o.id).includes(q) || (o.orderNumber && o.orderNumber.toLowerCase().includes(q));
      const matchCustomer = o.customer.toLowerCase().includes(q);
      const matchPhone = o.phone.includes(q);
      const matchConsignment = o.courierTrackingCode?.toLowerCase().includes(q) || o.courierConsignmentId?.toLowerCase().includes(q);

      if (matchNumber || matchCustomer || matchPhone || matchConsignment) {
        results.push({
          id: `ord-${o.id}`,
          title: isBn ? `অর্ডার #${o.id} - ${o.customer}` : `Order #${o.id} - ${o.customer}`,
          subtitle: isBn
            ? `৳${o.total} • ${o.status} • ${o.phone}${o.courierTrackingCode ? ` (চালান: ${o.courierTrackingCode})` : ''}`
            : `৳${o.total} • ${o.status} • ${o.phone}${o.courierTrackingCode ? ` (Tracking: ${o.courierTrackingCode})` : ''}`,
          category: 'order',
          targetPage: 'all_orders',
          badge: o.status,
        });
      }
    });

    // 2. Products
    products.forEach((p) => {
      const matchName = p.name.toLowerCase().includes(q);
      const matchSku = p.sku.toLowerCase().includes(q);
      const matchCat = p.category.toLowerCase().includes(q);

      if (matchName || matchSku || matchCat) {
        results.push({
          id: `prod-${p.id}`,
          title: p.name,
          subtitle: isBn
            ? `SKU: ${p.sku} • ৳${p.price} • স্টক: ${p.stock} • ${p.category}`
            : `SKU: ${p.sku} • ৳${p.price} • Stock: ${p.stock} • ${p.category}`,
          category: 'product',
          targetPage: 'product_catalogue',
          badge: p.status,
        });
      }
    });

    // 3. Customers
    customers.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.phone.includes(q)) {
        results.push({
          id: `cust-${c.id}`,
          title: c.name,
          subtitle: isBn
            ? `${c.phone} • মোট অর্ডার: ${c.totalOrders || 0} • ৳${c.totalSpent || 0}`
            : `${c.phone} • Total Orders: ${c.totalOrders || 0} • ৳${c.totalSpent || 0}`,
          category: 'customer',
          targetPage: 'all_customers',
        });
      }
    });

    // 4. Staff
    staff.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q) || (s.phone && s.phone.includes(q))) {
        results.push({
          id: `staff-${s.id}`,
          title: `${s.name} (${s.role})`,
          subtitle: isBn
            ? `${s.email} • ${s.phone || ''} • স্ট্যাটাস: ${s.status}`
            : `${s.email} • ${s.phone || ''} • Status: ${s.status}`,
          category: 'staff',
          targetPage: 'staff_directory',
        });
      }
    });
  }

  const handleSelect = (targetPage: string) => {
    onNavigate(targetPage);
    onClose();
  };

  const getIcon = (category: string) => {
    switch (category) {
      case 'order':
        return <ShoppingBag className="w-4 h-4 text-[#60A5FA]" />;
      case 'product':
        return <Package className="w-4 h-4 text-[#60A5FA]" />;
      case 'customer':
        return <Users className="w-4 h-4 text-[var(--admin-text-muted)]" />;
      case 'staff':
        return <ShieldCheck className="w-4 h-4 text-emerald-600" />;
      default:
        return <Receipt className="w-4 h-4 text-[#60A5FA]" />;
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#070B12]/70"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl shadow-sm overflow-hidden flex flex-col text-[var(--admin-text)]"
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)]">
          <Search className="w-5 h-5 text-[#60A5FA]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isBn
                ? 'অর্ডার নম্বর, কাস্টমার ফোন, প্রোডাক্ট SKU, চালান বা স্টাফ খুঁজুন...'
                : 'Search orders, phone, SKU, tracking or staff...'
            }
            className="flex-1 bg-transparent border-0 text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] text-sm focus:outline-none focus:ring-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-text-muted)] bg-[var(--admin-surface)] rounded-md border border-[var(--admin-border)]">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-[var(--admin-border)]">
          {query.trim().length === 0 ? (
            <div className="py-12 text-center text-[var(--admin-text-muted)]">
              <Search className="w-8 h-8 mx-auto mb-2 text-[#60A5FA] opacity-70" />
              <p className="text-sm font-medium text-[var(--admin-text)]">
                {isBn ? 'যেকোনো কিওয়ার্ড লিখে দ্রুত সার্চ করুন' : 'Type to instantly search across all modules'}
              </p>
              <p className="text-xs text-[var(--admin-text-muted)] mt-1">
                {isBn ? 'যেমন: 0171..., ALV-ORG-001, থ্রি-পিস, আনারকলি' : 'Example: 0171..., ALV-ORG-001, Three Piece, Anarkali'}
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center text-[var(--admin-text-muted)]">
              <p className="text-sm">
                {isBn ? `কোনো ফলাফল পাওয়া যায়নি ("${query}")` : `No matching records found ("${query}")`}
              </p>
            </div>
          ) : (
            results.slice(0, 15).map((r) => (
              <div
                key={r.id}
                onClick={() => handleSelect(r.targetPage)}
                className="clickable-item flex items-center justify-between p-3 rounded-xl hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                    {getIcon(r.category)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-[var(--admin-text)] group-hover:text-[#60A5FA] transition-colors">
                        {r.title}
                      </h4>
                      {r.badge && (
                        <span className="px-2 py-0.5 text-[10px] rounded-full bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]">
                          {r.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">{r.subtitle}</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--admin-text-muted)] group-hover:text-[#60A5FA]" />
              </div>
            ))
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 bg-[var(--admin-surface-alt)] border-t border-[var(--admin-border)] flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
          <span>{isBn ? 'ন্যাভিগেট করতে ফলাফলে ক্লিক করুন' : 'Click any result to navigate'}</span>
          <span>{isBn ? 'আলভিনা সেন্ট্রাল সার্চ' : 'ALVINA Central Search'}</span>
        </div>
      </div>
    </div>
  );
};
