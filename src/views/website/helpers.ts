import { Product } from '../../types';

export const getProductDivision = (p: Product): 'Dress' | 'Skincare' | 'Beauty Parlour' =>
  p.productDivision ||
  (/skin|serum|cleanser|sunscreen|cream|moistur|toner|beauty/i.test(
    `${p.mainDepartment || ''} ${p.category || ''}`
  )
    ? 'Skincare'
    : 'Dress');

export const getActivePrice = (p: Product): number =>
  p.offer > 0 && p.offer < p.price ? p.offer : p.price;

export const getDiscountPercent = (p: Product): number => {
  if (!p.price || p.price <= 0 || !(p.offer > 0 && p.offer < p.price)) return 0;
  return Math.round(((p.price - p.offer) / p.price) * 100);
};
