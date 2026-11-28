import { getSupabaseClient } from './supabaseClient';
import { Product } from '../types';

export interface ProductDbRow {
  id: number;
  store_id: string;
  name: string;
  slug?: string;
  sku: string;
  description?: string;
  category: string;
  price: number;
  offer: number;
  offer_price?: number;
  stock: number;
  cost_price?: number;
  image?: string;
  image_url?: string;
  status: string;
  stitching?: string;
  fabric?: string;
  print_type?: string;
  sizes?: any;
  designs?: any;
  created_at?: string;
  updated_at?: string;
}

export interface ProductServiceResult<T = Product> {
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
  isRlsError?: boolean;
}

export interface ProductListResult {
  success: boolean;
  data?: Product[];
  error?: string;
  errorCode?: string;
  isTableMissing?: boolean;
}

/**
 * Formats raw Supabase/PostgREST error objects into clear, actionable messages.
 */
export function formatProductError(err: any): { message: string; code?: string; isRls: boolean; isMissingTable: boolean } {
  if (!err) {
    return { message: 'Unknown database error', isRls: false, isMissingTable: false };
  }

  const code = err.code || err.statusCode || '';
  const rawMsg = err.message || (typeof err === 'string' ? err : JSON.stringify(err));
  const lowerMsg = rawMsg.toLowerCase();

  const isRls =
    code === '42501' ||
    lowerMsg.includes('row-level security') ||
    lowerMsg.includes('policy') ||
    lowerMsg.includes('permission denied');

  const isMissingTable =
    code === '42P01' ||
    lowerMsg.includes('relation "public.products" does not exist') ||
    lowerMsg.includes('not found') && lowerMsg.includes('products');

  if (isMissingTable) {
    return {
      message: 'Supabase table "products" does not exist. Please run the SQL migration in your Supabase SQL Editor.',
      code,
      isRls: false,
      isMissingTable: true,
    };
  }

  if (isRls) {
    return {
      message: 'Supabase RLS Error: Row-Level Security policy blocked this modification. Only authorized administrators may alter products.',
      code,
      isRls: true,
      isMissingTable: false,
    };
  }

  if (code === '23505') {
    return {
      message: `Database constraint violation: A product with this SKU or ID already exists. (${rawMsg})`,
      code,
      isRls: false,
      isMissingTable: false,
    };
  }

  if (code === '23514') {
    return {
      message: `Check constraint failed: Price, offer, or stock cannot be negative. (${rawMsg})`,
      code,
      isRls: false,
      isMissingTable: false,
    };
  }

  return {
    message: rawMsg || 'Failed to communicate with Supabase.',
    code,
    isRls: false,
    isMissingTable: false,
  };
}

/**
 * Maps a frontend Product model to the Supabase database schema.
 */
export function mapProductToDatabase(p: Product, storeId: string = 'store-main'): Record<string, any> {
  const finalSizes = p.sizes || p.selectedSizes || ['36', '38', '40', '42', '44'];
  const generatedSlug = (p.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return {
    id: p.id,
    store_id: p.storeId || storeId,
    name: p.name.trim(),
    slug: p.slug || generatedSlug,
    sku: p.sku.trim() || `ALV-${p.id}`,
    description: p.description || '',
    category: p.category || 'Three Piece',
    price: Math.max(0, Number(p.price) || 0),
    offer: Math.max(0, Number(p.offer) || 0),
    stock: Math.max(0, Number(p.stock) || 0),
    cost_price: Math.max(0, Number(p.costPrice) || 0),
    image: p.image || '',
    image_url: p.image || '',
    status: p.status || 'Active',
    stitching: p.stitching || 'Stitched',
    fabric: p.fabric || 'Cotton',
    print_type: p.printType || 'Block-Print',
    sizes: finalSizes,
    designs: Array.isArray(p.designs) ? p.designs : [],
  };
}

/**
 * Maps a Supabase database row to the frontend Product model.
 */
export function mapDatabaseToProduct(row: any): Product {
  let parsedSizes: string[] = ['36', '38', '40', '42', '44'];
  if (Array.isArray(row.sizes)) {
    parsedSizes = row.sizes;
  } else if (typeof row.sizes === 'string') {
    try {
      parsedSizes = JSON.parse(row.sizes);
    } catch {
      parsedSizes = [row.sizes];
    }
  }

  let parsedDesigns: { designName: string; quantity: number }[] = [];
  if (Array.isArray(row.designs)) {
    parsedDesigns = row.designs;
  } else if (typeof row.designs === 'string') {
    try {
      parsedDesigns = JSON.parse(row.designs);
    } catch {
      parsedDesigns = [];
    }
  }

  return {
    id: Number(row.id),
    storeId: row.store_id || 'store-main',
    name: row.name || 'Unnamed Product',
    slug: row.slug || '',
    sku: row.sku || `ALV-${row.id}`,
    category: row.category || 'Three Piece',
    description: row.description || '',
    price: Number(row.price) || 0,
    offer: Number(row.offer) || 0,
    stock: Number(row.stock) || 0,
    costPrice: Number(row.cost_price) || 0,
    image: row.image || row.image_url || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    status: (row.status as any) || 'Active',
    stitching: (row.stitching as any) || 'Stitched',
    fabric: row.fabric || 'Cotton',
    printType: row.print_type || 'Block-Print',
    sizes: parsedSizes,
    selectedSizes: parsedSizes,
    designs: parsedDesigns,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Fetches all products from the Supabase database.
 */
export async function fetchProducts(storeId?: string): Promise<ProductListResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      error: 'Supabase client is not configured. Please supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    };
  }

  try {
    let query = client.from('products').select('*').order('created_at', { ascending: false });
    if (storeId) {
      query = query.eq('store_id', storeId);
    }

    const { data, error } = await query;
    if (error) {
      const formatted = formatProductError(error);
      return {
        success: false,
        error: formatted.message,
        errorCode: formatted.code,
        isTableMissing: formatted.isMissingTable,
      };
    }

    const products = (data || []).map(mapDatabaseToProduct);
    return {
      success: true,
      data: products,
    };
  } catch (err: any) {
    console.warn('Products query notice (using local catalog):', err?.message || err);
    return {
      success: false,
      error: 'Remote database offline',
    };
  }
}

/**
 * Inserts a new product into Supabase.
 */
export async function insertProduct(
  product: Product,
  storeId: string = 'store-main'
): Promise<ProductServiceResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  try {
    const payload = mapProductToDatabase(product, storeId);
    const { data, error } = await client
      .from('products')
      .insert([payload])
      .select()
      .single();

    if (error) {
      const formatted = formatProductError(error);
      return {
        success: false,
        error: formatted.message,
        errorCode: formatted.code,
        isRlsError: formatted.isRls,
      };
    }

    return {
      success: true,
      data: data ? mapDatabaseToProduct(data) : product,
    };
  } catch (err: any) {
    const formatted = formatProductError(err);
    return {
      success: false,
      error: formatted.message,
      errorCode: formatted.code,
      isRlsError: formatted.isRls,
    };
  }
}

/**
 * Updates an existing product by its stable database ID.
 */
export async function updateProduct(
  id: number,
  updates: Partial<Product>,
  storeId: string = 'store-main'
): Promise<ProductServiceResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  try {
    const updatePayload: Record<string, any> = {};

    if (updates.name !== undefined) {
      updatePayload.name = updates.name.trim();
      updatePayload.slug =
        updates.slug ||
        updates.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    if (updates.sku !== undefined) updatePayload.sku = updates.sku.trim();
    if (updates.category !== undefined) updatePayload.category = updates.category;
    if (updates.description !== undefined) updatePayload.description = updates.description;
    if (updates.price !== undefined) updatePayload.price = Math.max(0, Number(updates.price) || 0);
    if (updates.offer !== undefined) updatePayload.offer = Math.max(0, Number(updates.offer) || 0);
    if (updates.stock !== undefined) updatePayload.stock = Math.max(0, Number(updates.stock) || 0);
    if (updates.costPrice !== undefined) updatePayload.cost_price = Math.max(0, Number(updates.costPrice) || 0);
    if (updates.image !== undefined) {
      updatePayload.image = updates.image;
      updatePayload.image_url = updates.image;
    }
    if (updates.status !== undefined) updatePayload.status = updates.status;
    if (updates.stitching !== undefined) updatePayload.stitching = updates.stitching;
    if (updates.fabric !== undefined) updatePayload.fabric = updates.fabric;
    if (updates.printType !== undefined) updatePayload.print_type = updates.printType;
    if (updates.sizes !== undefined || updates.selectedSizes !== undefined) {
      updatePayload.sizes = updates.sizes || updates.selectedSizes;
    }
    if (updates.designs !== undefined) updatePayload.designs = updates.designs;
    if (updates.storeId !== undefined) updatePayload.store_id = updates.storeId || storeId;

    const { data, error } = await client
      .from('products')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      const formatted = formatProductError(error);
      return {
        success: false,
        error: formatted.message,
        errorCode: formatted.code,
        isRlsError: formatted.isRls,
      };
    }

    return {
      success: true,
      data: data ? mapDatabaseToProduct(data) : ({ ...updates, id } as Product),
    };
  } catch (err: any) {
    const formatted = formatProductError(err);
    return {
      success: false,
      error: formatted.message,
      errorCode: formatted.code,
      isRlsError: formatted.isRls,
    };
  }
}

/**
 * Deletes a product from Supabase by its stable database ID.
 */
export async function deleteProduct(id: number): Promise<{ success: boolean; error?: string; errorCode?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  try {
    const { error } = await client.from('products').delete().eq('id', id);
    if (error) {
      const formatted = formatProductError(error);
      return {
        success: false,
        error: formatted.message,
        errorCode: formatted.code,
      };
    }
    return { success: true };
  } catch (err: any) {
    const formatted = formatProductError(err);
    return {
      success: false,
      error: formatted.message,
      errorCode: formatted.code,
    };
  }
}

/**
 * Unified save product function: automatically routes to update or insert based on existing IDs.
 */
export async function saveProduct(
  product: Product,
  storeId: string = 'store-main',
  existingIds?: Set<number>
): Promise<{ success: boolean; data?: Product; isNew: boolean; error?: string }> {
  const isExisting = existingIds ? existingIds.has(product.id) : false;

  if (isExisting) {
    const res = await updateProduct(product.id, product, storeId);
    return {
      success: res.success,
      data: res.data,
      isNew: false,
      error: res.error,
    };
  }

  // Attempt insert. If conflict happens on ID, fallback to update.
  const insertRes = await insertProduct(product, storeId);
  if (insertRes.success) {
    return {
      success: true,
      data: insertRes.data,
      isNew: true,
    };
  }

  if (insertRes.errorCode === '23505') {
    // Conflict on primary key, perform update
    const updateRes = await updateProduct(product.id, product, storeId);
    return {
      success: updateRes.success,
      data: updateRes.data,
      isNew: false,
      error: updateRes.error,
    };
  }

  return {
    success: false,
    error: insertRes.error,
    isNew: true,
  };
}
