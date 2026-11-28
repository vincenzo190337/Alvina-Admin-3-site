/**
 * ALVINA ERP - LANDING PAGE CENTRAL CATALOG & STOREFRONT RESOLVER
 * Resolves live products, prices, discounts, stock, categories, collections,
 * and approved customer reviews from the single central ERP database.
 * Never caches stale copies of prices or stock.
 */

import { CustomerReview, DynamicCategory, Product, WebsiteCollection } from '../../../types';

export interface ResolvedLandingProduct {
  product: Product;
  effectivePrice: number;
  regularPrice: number;
  discountPercent: number;
  isPublished: boolean;
  isInStock: boolean;
  availableSizes: string[];
  availableColors: string[];
}

export function resolveProductForLanding(p: Product): ResolvedLandingProduct {
  const regularPrice = Number(p.price || 0);
  const hasOffer = Number(p.offer || 0) > 0 && Number(p.offer || 0) < regularPrice;
  const effectivePrice = hasOffer ? Number(p.offer) : regularPrice;
  const discountPercent =
    hasOffer && regularPrice > 0
      ? Math.round(((regularPrice - effectivePrice) / regularPrice) * 100)
      : 0;
  const isPublished = p.status === 'Active' && p.showOnWebsite !== false;
  const stockQty = Number(p.stock || 0);
  const isInStock = stockQty > 0 && p.status !== 'Out of stock';
  const availableSizes =
    Array.isArray(p.selectedSizes) && p.selectedSizes.length > 0
      ? p.selectedSizes
      : Array.isArray(p.sizes) && p.sizes.length > 0
      ? p.sizes
      : ['38', '40', '42', '44'];
  const availableColors =
    Array.isArray(p.colorVariants) && p.colorVariants.length > 0
      ? p.colorVariants.map((c) => c.name).filter(Boolean)
      : [];

  return {
    product: p,
    effectivePrice,
    regularPrice: Math.max(regularPrice, effectivePrice),
    discountPercent,
    isPublished,
    isInStock,
    availableSizes,
    availableColors,
  };
}

export function resolveBlockProducts(params: {
  products: Product[];
  manualProductIds?: number[];
  categoryFilter?: string;
  collectionId?: string;
  collections?: WebsiteCollection[];
  dynamicCategories?: DynamicCategory[];
  sortMode?: 'featured' | 'best_sellers' | 'new_arrivals' | 'all';
  limit?: number;
  includeUnpublishedForAdmin?: boolean;
}): { items: ResolvedLandingProduct[]; missingIds: number[]; unpublishedCount: number } {
  const {
    products,
    manualProductIds,
    categoryFilter,
    collectionId,
    collections = [],
    sortMode = 'all',
    limit = 8,
    includeUnpublishedForAdmin = false,
  } = params;

  const missingIds: number[] = [];
  let unpublishedCount = 0;

  let candidates: Product[] = [];

  if (Array.isArray(manualProductIds) && manualProductIds.length > 0) {
    manualProductIds.forEach((id) => {
      const found = products.find((p) => Number(p.id) === Number(id));
      if (!found) {
        missingIds.push(id);
      } else {
        candidates.push(found);
      }
    });
  } else if (collectionId) {
    const col = collections.find((c) => c.id === collectionId);
    if (col && Array.isArray(col.productIds) && col.productIds.length > 0) {
      candidates = products.filter((p) => col.productIds.includes(Number(p.id)));
    } else {
      candidates = [...products];
    }
  } else {
    candidates = [...products];
  }

  if (categoryFilter && categoryFilter !== 'All' && categoryFilter !== 'all') {
    const catLower = categoryFilter.toLowerCase();
    candidates = candidates.filter(
      (p) =>
        (p.category || '').toLowerCase() === catLower ||
        (p.mainDepartment || '').toLowerCase() === catLower ||
        (p.subcategory || '').toLowerCase() === catLower
    );
  }

  if (sortMode === 'featured') {
    const featured = candidates.filter((p) => p.isFeatured);
    if (featured.length > 0) candidates = featured;
  } else if (sortMode === 'best_sellers') {
    candidates = [...candidates].sort((a, b) => Number(b.soldCount || 0) - Number(a.soldCount || 0));
  } else if (sortMode === 'new_arrivals') {
    candidates = [...candidates].sort((a, b) => Number(b.id) - Number(a.id));
  }

  const resolved: ResolvedLandingProduct[] = [];
  for (const p of candidates) {
    const r = resolveProductForLanding(p);
    if (!r.isPublished) {
      unpublishedCount += 1;
      if (!includeUnpublishedForAdmin) continue;
    }
    resolved.push(r);
  }

  return {
    items: resolved.slice(0, limit),
    missingIds,
    unpublishedCount,
  };
}

export function resolveApprovedLandingReviews(
  reviews: CustomerReview[],
  productIds?: number[],
  limit = 6
): CustomerReview[] {
  const approved = reviews.filter((r) => r.status === 'Approved');
  if (Array.isArray(productIds) && productIds.length > 0) {
    const idSet = new Set(productIds.map((n) => Number(n)));
    const matched = approved.filter((r) => idSet.has(Number(r.productId)));
    if (matched.length > 0) return matched.slice(0, limit);
  }
  return approved.slice(0, limit);
}
