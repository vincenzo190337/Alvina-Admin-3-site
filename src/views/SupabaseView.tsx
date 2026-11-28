import React, { useState, useEffect } from 'react';
import {
  Database,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  Server,
  Zap,
  ArrowRight,
  ShieldCheck,
  FileCode,
  Download,
} from 'lucide-react';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
  syncAllToSupabase,
  ConnectionTestResult,
} from '../utils/supabaseClient';
import { Order, Product, Store, Merchant, StaffMember } from '../types';
import { sounds } from '../utils/soundEffects';

interface SupabaseViewProps {
  orders: Order[];
  products: Product[];
  stores?: Store[];
  merchants?: Merchant[];
  staff?: StaffMember[];
  onShowToast?: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SupabaseView: React.FC<SupabaseViewProps> = ({
  orders,
  products,
  stores = [],
  merchants = [],
  staff = [],
  onShowToast,
}) => {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    const cfg = getSupabaseConfig();
    setUrl(cfg.url);
    setAnonKey(cfg.anonKey);
    if (cfg.isConfigured) {
      testSupabaseConnection().then((res) => setTestResult(res));
    }
  }, []);

  const handleTest = async () => {
    setIsTesting(true);
    sounds.playBeep();
    const res = await testSupabaseConnection(url, anonKey);
    setIsTesting(false);
    setTestResult(res);
    if (res.success) {
      sounds.playSuccess();
      onShowToast?.('success', res.message);
    } else {
      sounds.playError();
      onShowToast?.('error', res.message);
    }
  };

  const handleSave = () => {
    sounds.playSuccess();
    saveSupabaseConfig(url, anonKey);
    handleTest();
    onShowToast?.('success', 'Supabase credentials saved successfully!');
  };

  const handleSyncData = async () => {
    setIsSyncing(true);
    sounds.playCash();
    const res = await syncAllToSupabase({
      orders,
      products,
      stores,
      merchants,
      staff,
    });
    setIsSyncing(false);

    if (res.success) {
      sounds.playSuccess();
      onShowToast?.(
        'success',
        `Successfully synced ${res.count} records (Orders, Products, Stores) to Supabase!`
      );
    } else {
      sounds.playError();
      onShowToast?.('error', res.error || 'Failed to sync to Supabase.');
    }
  };

  const copyToClipboard = (text: string, identifier: string) => {
    navigator.clipboard.writeText(text);
    sounds.playBeep();
    setCopiedVar(identifier);
    setTimeout(() => setCopiedVar(null), 2500);
  };

  const handleCopySqlScript = () => {
    const sql = `-- ==============================================================================
-- ALVINA COMMERCE - MASTER SUPABASE DATABASE SCHEMA MIGRATION
-- Target: Your Supabase Project (PostgreSQL)
-- Paste into Supabase Dashboard -> SQL Editor and click "Run"
-- ==============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE IF NOT EXISTS public.stores (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'Showroom',
    phone TEXT,
    address TEXT,
    currency TEXT NOT NULL DEFAULT '৳',
    is_default BOOLEAN NOT NULL DEFAULT false,
    banner_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.product_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    slug TEXT,
    description TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.products (
    id BIGINT PRIMARY KEY,
    store_id TEXT REFERENCES public.stores(id) ON DELETE SET NULL DEFAULT 'store-main',
    name TEXT NOT NULL,
    slug TEXT,
    sku TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL DEFAULT 'Three Piece',
    price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    offer NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (offer >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    cost_price NUMERIC(12, 2) DEFAULT 0,
    image TEXT,
    image_url TEXT,
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Draft', 'Out of stock', 'Inactive')),
    stitching TEXT DEFAULT 'Stitched',
    fabric TEXT DEFAULT 'Cotton',
    print_type TEXT DEFAULT 'Block-Print',
    sizes JSONB DEFAULT '["36", "38", "40", "42", "44"]'::jsonb,
    designs JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.product_variants (
    id BIGINT PRIMARY KEY,
    product_id BIGINT REFERENCES public.products(id) ON DELETE CASCADE,
    sku TEXT,
    size TEXT NOT NULL,
    color TEXT,
    price NUMERIC(12, 2) NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.orders (
    id BIGINT PRIMARY KEY,
    store_id TEXT REFERENCES public.stores(id) ON DELETE SET NULL DEFAULT 'store-main',
    order_number TEXT,
    date TEXT NOT NULL,
    customer TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    shipping_note TEXT,
    delivery_method TEXT NOT NULL DEFAULT 'Courier',
    payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
    source TEXT NOT NULL DEFAULT 'Website',
    area TEXT NOT NULL DEFAULT 'dhaka',
    dress_size TEXT,
    custom_area TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
    delivery_charge NUMERIC(12, 2) NOT NULL DEFAULT 80,
    discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    advance NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    due NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Pending',
    note TEXT,
    courier_service TEXT,
    consignment_id TEXT,
    tracking_id TEXT,
    courier_status TEXT,
    is_printed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT REFERENCES public.products(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    reason TEXT,
    reference_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.merchants (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    owner TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    status TEXT NOT NULL DEFAULT 'Active',
    address TEXT,
    is_verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.staff (
    id BIGINT PRIMARY KEY,
    store_id TEXT REFERENCES public.stores(id) ON DELETE SET NULL DEFAULT 'store-main',
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'Staff',
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'Active',
    is_verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.coupons (
    id BIGINT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL DEFAULT 'Percentage',
    discount_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
    min_spend NUMERIC(10, 2) DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- RLS Security Configuration
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read stores" ON public.stores FOR SELECT USING (true);
CREATE POLICY "Allow admin write stores" ON public.stores FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read categories" ON public.product_categories FOR SELECT USING (true);
CREATE POLICY "Allow admin write categories" ON public.product_categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Allow admin write products" ON public.products FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read variants" ON public.product_variants FOR SELECT USING (true);
CREATE POLICY "Allow admin write variants" ON public.product_variants FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public create orders" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Allow admin all orders" ON public.orders FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read coupons" ON public.coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Allow admin write coupons" ON public.coupons FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow admin all merchants" ON public.merchants FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow admin all staff" ON public.staff FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow admin all inventory" ON public.inventory_movements FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Realtime Setup
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stores;`;
    navigator.clipboard.writeText(sql);
    sounds.playSuccess();
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
    onShowToast?.('success', 'Complete Supabase SQL migration script copied to clipboard!');
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[var(--admin-surface)] via-[var(--admin-surface)] to-[var(--admin-info-bg)] border border-[var(--admin-border)] shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#3ecf8e]/20 text-[#3ecf8e] border border-[var(--admin-border)]/40 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                <span>Supabase & Vercel Native Integration</span>
              </span>
              {testResult?.success && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Live & Connected ({testResult.latencyMs}ms)</span>
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--admin-text)] tracking-tight flex items-center gap-2">
              <span>SUPABASE & VERCEL CLOUD DATABASE</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--admin-text)] mt-1 max-w-2xl">
              Connect your live Supabase PostgreSQL database and deploy on Vercel with automatic
              real-time synchronization for orders, inventory, products, and multi-stores.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleSyncData}
              disabled={isSyncing || !url || !anonKey}
              className="px-4 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-[#3ecf8e] to-[#25a768] text-[var(--admin-success-text)] hover:brightness-110 flex items-center gap-2 transition-all shadow-lg shadow-[#3ecf8e]/20 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing to Supabase...' : 'Sync Data to Supabase'}</span>
            </button>

            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-xl font-bold text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] flex items-center gap-1.5 transition-colors"
            >
              <span>Supabase Dashboard</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Grid: Credentials & Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Supabase Configuration Form */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Server className="w-4 h-4 text-[#60A5FA]" />
              <span>API Credentials (API কী ও প্রজেক্ট সেটিংস)</span>
            </h2>
            <span className="text-[11px] text-[var(--admin-text-muted)]">Settings &gt; API in Supabase</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1.5">
                Supabase Project URL (প্রজেক্ট ইউআরএল) *
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-project-ref.supabase.co"
                className="w-full px-3.5 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#2563EB] outline-none font-mono text-xs"
              />
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                Found in your Supabase Dashboard under <strong>Project Settings &gt; API &gt; Project URL</strong>.
              </p>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1.5">
                Supabase Anon / Public Key (পাবলিক কী) *
              </label>
              <textarea
                rows={3}
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJy..."
                className="w-full px-3.5 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#2563EB] outline-none font-mono text-xs"
              />
              <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                Safe for client-side API calls. Found under <strong>Project Settings &gt; API &gt; anon public</strong>.
              </p>
            </div>

            {/* Test Connection Result Box */}
            {testResult && (
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs animate-in fade-in ${
                  testResult.success
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="font-bold">{testResult.message}</p>
                  {testResult.latencyMs && (
                    <p className="text-[11px] opacity-80">
                      Response Time: {testResult.latencyMs}ms | REST API v1 Verified
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-2 rounded-xl font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-md"
              >
                Save & Connect Supabase
              </button>

              <button
                type="button"
                onClick={handleTest}
                disabled={isTesting || !url || !anonKey}
                className="px-4 py-2 rounded-xl font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border border-[var(--admin-border)] transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Vercel Environment Variables */}
        <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--admin-border)]">
            <Cloud className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold text-[var(--admin-text)]">Vercel Deployment Variables</h2>
          </div>

          <p className="text-xs text-[var(--admin-text-muted)]">
            Copy and paste these Environment Variables in your <strong>Vercel Project Settings &gt; Environment Variables</strong>:
          </p>

          <div className="space-y-3 text-xs">
            {/* Var 1: URL */}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                <span className="font-mono text-[11px] text-[#38bdf8] font-bold">VITE_SUPABASE_URL</span>
                <button
                  onClick={() => copyToClipboard(url, 'url')}
                  className="hover:text-[var(--admin-text)] flex items-center gap-1 text-[11px]"
                >
                  {copiedVar === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedVar === 'url' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="font-mono text-[11px] text-[var(--admin-text)] truncate">{url || 'https://your-project.supabase.co'}</p>
            </div>

            {/* Var 2: Publishable Key */}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                <span className="font-mono text-[11px] text-[#38bdf8] font-bold">VITE_SUPABASE_PUBLISHABLE_KEY</span>
                <button
                  onClick={() => copyToClipboard(anonKey, 'pubkey')}
                  className="hover:text-[var(--admin-text)] flex items-center gap-1 text-[11px]"
                >
                  {copiedVar === 'pubkey' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedVar === 'pubkey' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="font-mono text-[11px] text-[var(--admin-text)] truncate">{anonKey || 'eyJhbGciOiJIUzI1Ni...'}</p>
            </div>

            {/* Var 3: Anon Key (Alias) */}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="flex items-center justify-between text-[var(--admin-text-muted)]">
                <span className="font-mono text-[11px] text-[#38bdf8] font-bold">VITE_SUPABASE_ANON_KEY</span>
                <button
                  onClick={() => copyToClipboard(anonKey, 'key')}
                  className="hover:text-[var(--admin-text)] flex items-center gap-1 text-[11px]"
                >
                  {copiedVar === 'key' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedVar === 'key' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="font-mono text-[11px] text-[var(--admin-text)] truncate">{anonKey || 'eyJhbGciOiJIUzI1Ni...'}</p>
            </div>
          </div>

          {/* SQL Schema Copy Button */}
          <div className="pt-2 border-t border-[var(--admin-border)]">
            <button
              onClick={handleCopySqlScript}
              className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[#2563EB] flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {copiedSql ? <Check className="w-4 h-4 text-emerald-400" /> : <FileCode className="w-4 h-4 text-[#60A5FA]" />}
              <span>{copiedSql ? 'SQL Script Copied!' : 'Copy Supabase SQL Migration Script'}</span>
            </button>
            <p className="text-[10px] text-[var(--admin-text-muted)] mt-1.5 text-center">
              Click to copy complete SQL code. Paste it into Supabase SQL Editor and click Run.
            </p>
          </div>
        </div>
      </div>

      {/* SQL Migration Script Preview Box */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-[#3ecf8e]" />
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              Database Tables & Architecture (Supabase Tables)
            </h3>
          </div>
          <span className="text-xs text-[var(--admin-text-muted)]">9 Tables • RLS Security Enabled</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 text-xs">
          {[
            { name: 'stores', desc: 'Multi-store outlets', count: stores.length },
            { name: 'orders', desc: 'Orders & transactions', count: orders.length },
            { name: 'products', desc: 'Stock & variants', count: products.length },
            { name: 'merchants', desc: 'Merchants & owners', count: merchants.length },
            { name: 'staff', desc: 'Staff & permissions', count: staff.length },
          ].map((tbl) => (
            <div key={tbl.name} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-[#60A5FA]">{tbl.name}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] font-mono">
                  {tbl.count}
                </span>
              </div>
              <p className="text-[11px] text-[var(--admin-text-muted)]">{tbl.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
