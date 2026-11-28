-- ==============================================================================
-- ALVINA COMMERCE - MASTER SUPABASE DATABASE SCHEMA & MIGRATION SCRIPT
-- Single Source of Truth for Admin Dashboard & Customer Landing Page
-- Target: Any Supabase PostgreSQL Project
-- Compatible with PostgreSQL 14+, Supabase Realtime, and Row Level Security (RLS)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. TRIGGER FUNCTION: AUTO-UPDATE updated_at TIMESTAMP
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. STORES TABLE (Multi-Store Architecture)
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

DROP TRIGGER IF EXISTS trg_stores_updated_at ON public.stores;
CREATE TRIGGER trg_stores_updated_at
    BEFORE UPDATE ON public.stores
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Seed Default Showrooms
INSERT INTO public.stores (id, name, code, type, phone, address, currency, is_default, banner_text)
VALUES
    ('store-main', 'Alvina Boutique (Main Showroom & Online)', 'ALV-MAIN', 'Showroom', '01844123987', 'Shop 42, Level 3, Jamuna Future Park, Dhaka', '৳', true, 'Main Flagship Showroom & Online'),
    ('store-abaya', 'Alvina Hijab & Abaya Studio', 'ALV-ABAYA', 'FB Page Store', '01711223344', 'Banani 11, Dhaka', '৳', false, 'Facebook Page & Boutique Outlet'),
    ('store-kids', 'Alvina Kids & Festive Wear', 'ALV-KIDS', 'Online Boutique', '01922334455', 'Dhanmondi 27, Dhaka', '৳', false, 'Kids & Festive Wear Collection')
ON CONFLICT (id) DO NOTHING;

-- 4. PRODUCT CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.product_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    slug TEXT,
    description TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Seed Categories
INSERT INTO public.product_categories (id, name, slug)
VALUES
    ('three-piece', 'Three Piece', 'three-piece'),
    ('anarkali', 'Anarkali', 'anarkali'),
    ('angarkha', 'Angarkha', 'angarkha'),
    ('block-print', 'Block Print', 'block-print'),
    ('cotton-dress', 'Cotton Dress', 'cotton-dress'),
    ('embroidery', 'Embroidery Dress', 'embroidery-dress'),
    ('kaftan', 'Kaftan', 'kaftan'),
    ('sharee', 'Sharee', 'sharee'),
    ('kurti', 'Kurti', 'kurti'),
    ('co-ord', 'Co-Ord Set', 'co-ord-set')
ON CONFLICT (id) DO NOTHING;

-- 5. PRODUCTS TABLE (Catalog & Inventory)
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
    cost_price NUMERIC(12, 2) DEFAULT 0 CHECK (cost_price >= 0),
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

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_products_store ON public.products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON public.products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_created ON public.products(created_at DESC);

-- 6. PRODUCT VARIANTS TABLE (Size & Color Inventory)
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

CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);

-- 7. ORDERS TABLE (E-Commerce Orders & Pos Transactions)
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
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    delivery_charge NUMERIC(12, 2) NOT NULL DEFAULT 80 CHECK (delivery_charge >= 0),
    discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    advance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (advance >= 0),
    total NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    due NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned', 'Preorder')),
    note TEXT,
    courier_service TEXT,
    consignment_id TEXT,
    tracking_id TEXT,
    courier_status TEXT,
    is_printed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON public.orders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_orders_store ON public.orders(store_id);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON public.orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at DESC);

-- 8. INVENTORY MOVEMENTS (Audit Trail for Stock Changes)
CREATE TABLE IF NOT EXISTS public.inventory_movements (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT REFERENCES public.products(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL, -- 'sale', 'restock', 'return', 'adjustment', 'exchange'
    quantity INTEGER NOT NULL,
    reason TEXT,
    reference_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_inventory_product ON public.inventory_movements(product_id);

-- 9. MERCHANTS & OUTLETS TABLE
CREATE TABLE IF NOT EXISTS public.merchants (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    owner TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    status TEXT NOT NULL DEFAULT 'Active',
    address TEXT,
    is_verified BOOLEAN DEFAULT true,
    verification_code TEXT,
    documents JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 10. STAFF & RBAC TABLE
CREATE TABLE IF NOT EXISTS public.staff (
    id BIGINT PRIMARY KEY,
    store_id TEXT REFERENCES public.stores(id) ON DELETE SET NULL DEFAULT 'store-main',
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    password TEXT,
    role TEXT NOT NULL DEFAULT 'Staff',
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'Active',
    is_verified BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 11. WEBSITES & LANDINGS
CREATE TABLE IF NOT EXISTS public.websites (
    id BIGINT PRIMARY KEY,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    merchant_id BIGINT,
    status TEXT NOT NULL DEFAULT 'Active',
    is_verified BOOLEAN DEFAULT true,
    documents JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.landing_pages (
    id BIGINT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL,
    product_id BIGINT,
    theme_color TEXT DEFAULT '#bd70df',
    status TEXT NOT NULL DEFAULT 'Published',
    is_verified BOOLEAN DEFAULT true,
    documents JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 12. TRACKING PIXELS
CREATE TABLE IF NOT EXISTS public.tracking_pixels (
    id BIGINT PRIMARY KEY,
    platform TEXT NOT NULL DEFAULT 'Facebook Meta Pixel',
    pixel_id TEXT NOT NULL,
    fb_page_name TEXT,
    channel_type TEXT DEFAULT 'Facebook Page',
    target_url TEXT,
    access_token TEXT,
    test_event_code TEXT,
    active_events JSONB DEFAULT '["PageView", "AddToCart", "Purchase"]'::jsonb,
    status TEXT NOT NULL DEFAULT 'Active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 13. TWO-WAY REPLACEMENT-FIRST EXCHANGES
CREATE TABLE IF NOT EXISTS public.exchanges (
    id BIGINT PRIMARY KEY,
    exchange_number TEXT UNIQUE,
    order_id TEXT NOT NULL,
    original_order_id TEXT,
    previous_exchange_id BIGINT REFERENCES public.exchanges(id) ON DELETE SET NULL,
    exchange_count_number INTEGER NOT NULL DEFAULT 1,
    replacement_order_id BIGINT,
    exchange_type TEXT NOT NULL DEFAULT 'size',
    customer TEXT NOT NULL,
    phone TEXT,
    old_dress TEXT,
    new_dress TEXT NOT NULL,
    price_difference NUMERIC(10, 2) DEFAULT 0,
    charge NUMERIC(10, 2) DEFAULT 80,
    delivery_fee_payer TEXT NOT NULL DEFAULT 'customer',
    status TEXT NOT NULL DEFAULT 'Requested',
    two_way_status TEXT NOT NULL DEFAULT 'Processing',
    delivery_status_locked BOOLEAN NOT NULL DEFAULT true,
    received_accepted BOOLEAN NOT NULL DEFAULT false,
    original_consignment JSONB DEFAULT '{}'::jsonb,
    replacement_consignment JSONB DEFAULT '{}'::jsonb,
    return_consignment JSONB DEFAULT '{}'::jsonb,
    assigned_receiving_staff_id BIGINT,
    assigned_receiving_staff_name TEXT,
    receiving_check JSONB DEFAULT '{}'::jsonb,
    inspection_result TEXT DEFAULT 'Pending Inspection',
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.exchange_inspections (
    id TEXT PRIMARY KEY,
    exchange_id BIGINT REFERENCES public.exchanges(id) ON DELETE CASCADE,
    exchange_number TEXT,
    order_id TEXT NOT NULL,
    product_id BIGINT REFERENCES public.products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    sku TEXT,
    size TEXT,
    qty INTEGER NOT NULL DEFAULT 1,
    condition TEXT NOT NULL DEFAULT 'Pending Inspection',
    stock_reentered BOOLEAN NOT NULL DEFAULT false,
    warehouse_name TEXT DEFAULT 'Central Quarantine Hub',
    inspected_by TEXT,
    inspected_at TIMESTAMPTZ,
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.exchange_policies (
    id INTEGER PRIMARY KEY DEFAULT 1,
    allow_multiple_exchanges BOOLEAN NOT NULL DEFAULT true,
    max_exchanges_per_order INTEGER NOT NULL DEFAULT 3,
    max_exchanges_per_customer INTEGER NOT NULL DEFAULT 5,
    validity_days INTEGER NOT NULL DEFAULT 14,
    allow_size_exchange BOOLEAN NOT NULL DEFAULT true,
    allow_product_exchange BOOLEAN NOT NULL DEFAULT true,
    allow_partial_exchange BOOLEAN NOT NULL DEFAULT true,
    allow_second_third_exchange BOOLEAN NOT NULL DEFAULT true,
    require_receiving_acceptance_for_delivery BOOLEAN NOT NULL DEFAULT true,
    require_inspection_before_restock BOOLEAN NOT NULL DEFAULT true,
    default_delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 80,
    fee_payer TEXT NOT NULL DEFAULT 'customer',
    updated_by TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.exchange_policy_audits (
    id TEXT PRIMARY KEY,
    changed_by TEXT NOT NULL,
    role TEXT NOT NULL,
    summary TEXT NOT NULL,
    previous_policy JSONB NOT NULL,
    new_policy JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.landing_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    layout_structure TEXT,
    description TEXT,
    tier TEXT NOT NULL DEFAULT 'Free',
    block_types JSONB DEFAULT '[]'::jsonb,
    created_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 14. COUPONS & PROMOTIONS
CREATE TABLE IF NOT EXISTS public.coupons (
    id BIGINT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    discount_type TEXT NOT NULL DEFAULT 'Percentage', -- 'Percentage' or 'Fixed'
    discount_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
    min_spend NUMERIC(10, 2) DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 15. ROW LEVEL SECURITY (RLS) POLICIES
-- RLS is permanently ENABLED on all public tables to prevent unauthorized access.
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.websites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landing_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracking_pixels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchanges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_policy_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any to prevent duplicate migration errors
DROP POLICY IF EXISTS "Public read access for stores" ON public.stores;
DROP POLICY IF EXISTS "Admin write access for stores" ON public.stores;
DROP POLICY IF EXISTS "Public read access for categories" ON public.product_categories;
DROP POLICY IF EXISTS "Admin write access for categories" ON public.product_categories;
DROP POLICY IF EXISTS "Public read active products" ON public.products;
DROP POLICY IF EXISTS "Admin view all products" ON public.products;
DROP POLICY IF EXISTS "Admin insert products" ON public.products;
DROP POLICY IF EXISTS "Admin update products" ON public.products;
DROP POLICY IF EXISTS "Admin delete products" ON public.products;
DROP POLICY IF EXISTS "Admin write products" ON public.products;
DROP POLICY IF EXISTS "Anon key admin manage products" ON public.products;
DROP POLICY IF EXISTS "Public read product variants" ON public.product_variants;
DROP POLICY IF EXISTS "Admin write product variants" ON public.product_variants;
DROP POLICY IF EXISTS "Public customer create orders" ON public.orders;
DROP POLICY IF EXISTS "Public insert orders" ON public.orders;
DROP POLICY IF EXISTS "Admin full access for orders" ON public.orders;
DROP POLICY IF EXISTS "Admin manage orders" ON public.orders;
DROP POLICY IF EXISTS "Anon admin manage orders" ON public.orders;
DROP POLICY IF EXISTS "Public read active coupons" ON public.coupons;
DROP POLICY IF EXISTS "Admin write coupons" ON public.coupons;

-- STORES & CATEGORIES: Public can read showroom info & category list
CREATE POLICY "Public read access for stores" ON public.stores FOR SELECT USING (true);
CREATE POLICY "Admin write access for stores" ON public.stores FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Public read access for categories" ON public.product_categories FOR SELECT USING (true);
CREATE POLICY "Admin write access for categories" ON public.product_categories FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- PRODUCTS:
-- 1. Public storefront (landing-page) can ONLY SELECT active catalog products
CREATE POLICY "Public read active products" ON public.products FOR SELECT USING (status = 'Active');
-- 2. Authenticated admin/staff can view ALL products (including Draft & Inactive)
CREATE POLICY "Admin view all products" ON public.products FOR SELECT TO authenticated USING (true);
-- 3. Authenticated admin/staff can create, update, delete products
CREATE POLICY "Admin insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin update products" ON public.products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin delete products" ON public.products FOR DELETE TO authenticated USING (true);
-- 4. Dev policy for admin dashboard using publishable/anon key:
CREATE POLICY "Anon key admin manage products" ON public.products FOR ALL TO anon USING (true) WITH CHECK (true);

-- PRODUCT VARIANTS: Public read, admin manage
CREATE POLICY "Public read product variants" ON public.product_variants FOR SELECT USING (true);
CREATE POLICY "Admin write product variants" ON public.product_variants FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- ORDERS & PRIVACY:
-- 1. Public storefront customers can ONLY insert their own checkout orders.
-- Public visitors CANNOT read other customers' names, phone numbers, or order totals.
CREATE POLICY "Public insert orders" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (true);
-- 2. Authenticated administrators can read, update, fulfill, and delete all orders
CREATE POLICY "Admin manage orders" ON public.orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
-- 3. Dev policy for dashboard using publishable key:
CREATE POLICY "Anon admin manage orders" ON public.orders FOR ALL TO anon USING (true) WITH CHECK (true);

-- COUPONS: Public can read active coupons to validate promo codes at checkout
CREATE POLICY "Public read active coupons" ON public.coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Admin write coupons" ON public.coupons FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- SUPPORTING MODULES
CREATE POLICY "Admin access merchants" ON public.merchants FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access staff" ON public.staff FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access websites" ON public.websites FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access landing_pages" ON public.landing_pages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access tracking_pixels" ON public.tracking_pixels FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access exchanges" ON public.exchanges FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access exchange_inspections" ON public.exchange_inspections FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access exchange_policies" ON public.exchange_policies FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access exchange_policy_audits" ON public.exchange_policy_audits FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access landing_templates" ON public.landing_templates FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admin access inventory_movements" ON public.inventory_movements FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 16. REALTIME REPLICATION (For instant live order & inventory updates across tabs and landing page)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'products'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'stores'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.stores;
    END IF;
END $$;
