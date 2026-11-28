import { createClient, SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import { Order, Product, Store, Merchant, StaffMember } from '../types';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
  source: 'env' | 'localStorage' | 'none';
}

const STORAGE_KEY_URL = 'alvina_supabase_url';
const STORAGE_KEY_KEY = 'alvina_supabase_anon_key';
const DEFAULT_SUPABASE_URL = '';

export const getSupabaseConfig = (): SupabaseConfig => {
  const metaEnv = (import.meta as any).env || {};
  let envUrl = metaEnv.VITE_SUPABASE_URL || '';
  const envKey = metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY || metaEnv.VITE_SUPABASE_ANON_KEY || '';

  let storedUrl = localStorage.getItem(STORAGE_KEY_URL) || '';
  let storedKey = localStorage.getItem(STORAGE_KEY_KEY) || '';

  // Clean out dead/scrapped Supabase URL if previously stored in browser
  if (storedUrl.includes('qtgensheyztoxvulemrf')) {
    localStorage.removeItem(STORAGE_KEY_URL);
    localStorage.removeItem(STORAGE_KEY_KEY);
    storedUrl = '';
    storedKey = '';
  }
  if (envUrl.includes('qtgensheyztoxvulemrf')) {
    envUrl = '';
  }

  const url = (storedUrl || envUrl || '').trim();
  const anonKey = (storedKey || envKey || '').trim();

  const isConfigured = Boolean(
    url &&
    anonKey &&
    !url.includes('your-project-id') &&
    !url.includes('qtgensheyztoxvulemrf')
  );
  const source = storedUrl || storedKey ? 'localStorage' : envUrl || envKey ? 'env' : 'none';

  return {
    url,
    anonKey,
    isConfigured,
    source,
  };
};

export const saveSupabaseConfig = (url: string, anonKey: string): void => {
  if (url && url.trim()) {
    localStorage.setItem(STORAGE_KEY_URL, url.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_URL);
  }

  if (anonKey && anonKey.trim()) {
    localStorage.setItem(STORAGE_KEY_KEY, anonKey.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_KEY);
  }
  cachedClient = null;
};

let cachedClient: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (cachedClient) return cachedClient;

  const config = getSupabaseConfig();
  if (!config.isConfigured) return null;

  try {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    return cachedClient;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    return null;
  }
};

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  latencyMs?: number;
  details?: any;
}

export const testSupabaseConnection = async (
  customUrl?: string,
  customKey?: string
): Promise<ConnectionTestResult> => {
  const config = getSupabaseConfig();
  const url = customUrl?.trim() || config.url;
  const key = customKey?.trim() || config.anonKey;

  if (!url || !key) {
    return {
      success: false,
      message: 'Supabase URL and Publishable/Anon Key are required.',
    };
  }

  const startTime = Date.now();
  try {
    const testClient = createClient(url, key);
    // Ping public table or rest endpoint
    const { data, error } = await testClient.from('products').select('id').limit(1);
    const latencyMs = Date.now() - startTime;

    if (!error) {
      return {
        success: true,
        message: `Successfully connected to Supabase PostgreSQL database! (Ping: ${latencyMs}ms)`,
        latencyMs,
        details: data,
      };
    }

    // If table doesn't exist yet, check REST endpoint directly
    const res = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
    });

    if (res.ok || res.status === 200 || res.status === 404) {
      return {
        success: true,
        message: `Connected to Supabase project! (Status: ${res.status}, Latency: ${latencyMs}ms). Please run the SQL schema migration if tables are not yet created.`,
        latencyMs,
      };
    }

    return {
      success: false,
      message: `Supabase returned status ${res.status} (${res.statusText}). Check credentials.`,
      latencyMs,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || 'Could not reach Supabase. Check URL and internet connectivity.',
    };
  }
};

// ==========================================
// DATA MAPPERS (Database Snake_case <-> App Model)
// ==========================================

export const mapProductToDb = (p: Product, defaultStoreId: string = 'store-main') => {
  const finalStock = Number(p.stock) >= 0 ? Number(p.stock) : 0;
  return {
    id: p.id,
    store_id: p.storeId || defaultStoreId,
    name: p.name,
    slug: p.slug || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    sku: p.sku,
    description: p.description || '',
    category: p.category || 'Three Piece',
    price: Number(p.price) || 0,
    offer: Number(p.offer) || 0,
    stock: finalStock,
    cost_price: Number(p.costPrice) || 0,
    image: p.image || '',
    image_url: p.image || '',
    status: p.status || 'Active',
    stitching: p.stitching || 'Stitched',
    fabric: p.fabric || 'Cotton',
    print_type: p.printType || 'Block-Print',
    sizes: p.sizes || p.selectedSizes || ['36', '38', '40', '42', '44'],
    designs: p.designs || [],
  };
};

export const mapDbToProduct = (row: any): Product => {
  const rawSizes = Array.isArray(row.sizes) ? row.sizes : ['36', '38', '40', '42', '44'];
  return {
    id: Number(row.id),
    storeId: row.store_id || 'store-main',
    name: row.name || 'Unnamed Product',
    slug: row.slug || '',
    category: row.category || 'Three Piece',
    sku: row.sku || `ALV-${row.id}`,
    description: row.description || '',
    price: Number(row.price) || 0,
    offer: Number(row.offer) || 0,
    stock: Number(row.stock) || 0,
    costPrice: Number(row.cost_price) || 0,
    image: row.image || row.image_url || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    status: row.status || 'Active',
    stitching: row.stitching || 'Stitched',
    fabric: row.fabric || 'Cotton',
    printType: row.print_type || 'Block-Print',
    sizes: rawSizes,
    selectedSizes: rawSizes,
    designs: Array.isArray(row.designs) ? row.designs : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const mapOrderToDb = (o: Order, defaultStoreId: string = 'store-main') => {
  return {
    id: o.id,
    store_id: o.storeId || defaultStoreId,
    order_number: o.orderNumber || `ALV-${o.id}`,
    date: o.date,
    customer: o.customer,
    phone: o.phone,
    email: o.email || null,
    address: o.address,
    shipping_note: o.shippingNote || null,
    delivery_method: o.deliveryMethod || 'Courier',
    payment_method: o.paymentMethod || 'Cash on Delivery',
    source: o.source || 'Website',
    area: o.area || 'dhaka',
    dress_size: o.dressSize || null,
    custom_area: o.customArea || null,
    items: Array.isArray(o.items) ? o.items : [],
    subtotal: Number(o.subtotal) || 0,
    delivery_charge: Number(o.charge) || 80,
    discount: Number(o.discount) || 0,
    advance: Number(o.advance) || 0,
    total: Number(o.total) || 0,
    due: Number(o.due) || 0,
    status: o.status || 'Pending',
    note: o.note || null,
    courier_service: o.courierService || null,
    consignment_id: o.courierConsignmentId || null,
    tracking_id: o.courierTrackingCode || null,
    courier_status: o.courierStatus || null,
    is_printed: Boolean(o.isPrinted),
  };
};

export const mapDbToOrder = (row: any): Order => {
  return {
    id: Number(row.id),
    storeId: row.store_id || 'store-main',
    orderNumber: row.order_number || `ALV-${row.id}`,
    date: row.date || new Date().toISOString().split('T')[0],
    customer: row.customer || 'Unknown Customer',
    phone: row.phone || '',
    email: row.email || undefined,
    address: row.address || '',
    shippingNote: row.shipping_note || undefined,
    deliveryMethod: row.delivery_method || 'Courier',
    paymentMethod: row.payment_method || 'Cash on Delivery',
    source: row.source || 'Website',
    area: row.area || 'dhaka',
    dressSize: row.dress_size || undefined,
    customArea: row.custom_area || undefined,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    charge: Number(row.delivery_charge) || 0,
    discount: Number(row.discount) || 0,
    advance: Number(row.advance) || 0,
    total: Number(row.total) || 0,
    due: Number(row.due) || 0,
    status: row.status || 'Pending',
    note: row.note || undefined,
    courierService: row.courier_service || undefined,
    courierTrackingCode: row.tracking_id || undefined,
    courierConsignmentId: row.consignment_id || undefined,
    courierStatus: row.courier_status || undefined,
    isPrinted: Boolean(row.is_printed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

// ==========================================
// ASYNC CRUD OPERATIONS
// ==========================================

export const fetchProductsFromSupabase = async (storeId?: string): Promise<Product[] | null> => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    let query = client.from('products').select('*').order('created_at', { ascending: false });
    if (storeId) {
      query = query.eq('store_id', storeId);
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data) return [];
    return data.map(mapDbToProduct);
  } catch (err: any) {
    console.warn('Supabase products fetch notice (using local storage):', err?.message || err);
    return null;
  }
};

export const upsertProductToSupabase = async (
  product: Product,
  storeId: string = 'store-main'
): Promise<{ success: boolean; data?: Product; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: 'Supabase client is not configured' };
  }

  try {
    const payload = mapProductToDb(product, storeId);
    const { data, error } = await client
      .from('products')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data: data ? mapDbToProduct(data) : product };
  } catch (err: any) {
    console.error('Error upserting product to Supabase:', err);
    return { success: false, error: err?.message || 'Failed to save product' };
  }
};

export const deleteProductFromSupabase = async (id: number): Promise<{ success: boolean; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: 'Supabase is not configured' };

  try {
    const { error } = await client.from('products').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting product from Supabase:', err);
    return { success: false, error: err?.message };
  }
};

export const fetchOrdersFromSupabase = async (storeId?: string): Promise<Order[] | null> => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    let query = client.from('orders').select('*').order('created_at', { ascending: false });
    if (storeId) {
      query = query.eq('store_id', storeId);
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data) return [];
    return data.map(mapDbToOrder);
  } catch (err: any) {
    console.warn('Supabase orders fetch notice (using local storage):', err?.message || err);
    return null;
  }
};

export const upsertOrderToSupabase = async (
  order: Order,
  storeId: string = 'store-main'
): Promise<{ success: boolean; data?: Order; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: 'Supabase client is not configured' };
  }

  try {
    const payload = mapOrderToDb(order, storeId);
    const { data, error } = await client
      .from('orders')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data: data ? mapDbToOrder(data) : order };
  } catch (err: any) {
    console.error('Error upserting order to Supabase:', err);
    return { success: false, error: err?.message || 'Failed to save order' };
  }
};

export const updateOrderStatusInSupabase = async (
  orderId: number,
  status: string
): Promise<{ success: boolean; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: 'Supabase is not configured' };

  try {
    const { error } = await client
      .from('orders')
      .update({ status })
      .eq('id', orderId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating order status in Supabase:', err);
    return { success: false, error: err?.message };
  }
};

export const deleteOrderFromSupabase = async (id: number): Promise<{ success: boolean; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) return { success: false, error: 'Supabase is not configured' };

  try {
    const { error } = await client.from('orders').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting order from Supabase:', err);
    return { success: false, error: err?.message };
  }
};

export const fetchStoresFromSupabase = async (): Promise<Store[] | null> => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client.from('stores').select('*').order('created_at', { ascending: true });
    if (error) throw error;
    if (!data) return [];
    return data.map((s: any) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      type: s.type,
      phone: s.phone,
      address: s.address,
      currency: s.currency,
      isDefault: s.is_default,
      bannerText: s.banner_text,
      createdAt: s.created_at,
    }));
  } catch (err: any) {
    console.warn('Supabase stores fetch notice (using local storage):', err?.message || err);
    return null;
  }
};

export const syncAllToSupabase = async (payload: {
  stores?: Store[];
  products?: Product[];
  orders?: Order[];
  merchants?: Merchant[];
  staff?: StaffMember[];
}): Promise<{ success: boolean; count: number; error?: string }> => {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, count: 0, error: 'Supabase is not configured yet. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.' };
  }

  let totalSynced = 0;

  try {
    if (payload.stores && payload.stores.length > 0) {
      const records = payload.stores.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        type: s.type,
        phone: s.phone || null,
        address: s.address || null,
        currency: s.currency || '৳',
        is_default: Boolean(s.isDefault),
        banner_text: s.bannerText || null,
      }));
      const { error } = await client.from('stores').upsert(records, { onConflict: 'id' });
      if (error) throw error;
      totalSynced += records.length;
    }

    if (payload.products && payload.products.length > 0) {
      const records = payload.products.map((p) => mapProductToDb(p));
      const { error } = await client.from('products').upsert(records, { onConflict: 'id' });
      if (error) throw error;
      totalSynced += records.length;
    }

    if (payload.orders && payload.orders.length > 0) {
      const records = payload.orders.map((o) => mapOrderToDb(o));
      const { error } = await client.from('orders').upsert(records, { onConflict: 'id' });
      if (error) throw error;
      totalSynced += records.length;
    }

    return { success: true, count: totalSynced };
  } catch (error: any) {
    console.error('Supabase Sync Error:', error);
    return { success: false, count: totalSynced, error: error?.message || 'Sync failed' };
  }
};

// ==========================================
// REALTIME SUBSCRIPTIONS
// ==========================================

export const subscribeToOrders = (
  onInsertOrUpdate: (order: Order, eventType: 'INSERT' | 'UPDATE' | 'DELETE') => void
): (() => void) => {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel: RealtimeChannel = client
    .channel('orders-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders' },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          onInsertOrUpdate({ id: Number(payload.old.id) } as any, 'DELETE');
        } else if (payload.new) {
          const parsed = mapDbToOrder(payload.new);
          onInsertOrUpdate(parsed, payload.eventType as 'INSERT' | 'UPDATE');
        }
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
};

export const subscribeToProducts = (
  onInsertOrUpdate: (product: Product, eventType: 'INSERT' | 'UPDATE' | 'DELETE') => void
): (() => void) => {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel: RealtimeChannel = client
    .channel('products-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products' },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          onInsertOrUpdate({ id: Number(payload.old.id) } as any, 'DELETE');
        } else if (payload.new) {
          const parsed = mapDbToProduct(payload.new);
          onInsertOrUpdate(parsed, payload.eventType as 'INSERT' | 'UPDATE');
        }
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
};
