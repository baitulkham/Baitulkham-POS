import type { Product } from './types';

export function unitPriceOf(product: Product, wholesale: boolean) {
  const wholesalePrice = product.wholesalePrice ?? 0;
  return wholesale && wholesalePrice > 0 ? wholesalePrice : product.salePrice;
}

export function isCounterItem(product: Product, products: Product[]) {
  if (product.type === 'RAW_MATERIAL') return false;
  if (product.salePrice > 0) return true;
  return products.some(
    (row) => row.parentId === product.id && row.type !== 'RAW_MATERIAL' && row.salePrice > 0,
  );
}

export function sizeRows(parentId: string, products: Product[]) {
  return products.filter(
    (row) => row.parentId === parentId && row.type !== 'RAW_MATERIAL' && row.salePrice > 0,
  );
}

export function productHaystack(product: Product, products: Product[]) {
  const parent = product.parentId ? products.find((row) => row.id === product.parentId) : undefined;
  return [
    product.name,
    product.nameUr,
    product.sku,
    product.barcode ?? '',
    product.sizeLabel ?? '',
    parent?.name ?? '',
    parent?.nameUr ?? '',
    parent?.sku ?? '',
  ]
    .join(' ')
    .toLowerCase();
}

export function findByBarcode(query: string, products: Product[]) {
  const code = query.trim().toLowerCase();
  if (!code) return undefined;
  return products.find(
    (row) =>
      row.type !== 'RAW_MATERIAL' &&
      row.salePrice > 0 &&
      (row.barcode ?? '').trim().toLowerCase() === code,
  );
}

export function catalogCards(products: Product[], query: string, segment: string) {
  const counter = products.filter((row) => isCounterItem(row, products));
  const q = query.trim().toLowerCase();
  return counter.filter((product) => {
    if (segment !== 'ALL' && product.segment !== segment) return false;
    const sizes = sizeRows(product.id, products);
    if (!q) return !product.parentId || !counter.some((row) => row.id === product.parentId);
    if (productHaystack(product, products).includes(q)) return true;
    return sizes.some((row) => productHaystack(row, products).includes(q));
  });
}

export function shopDay() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function creditWouldExceed(
  customer: { id: string; balance: number; creditLimit?: number } | undefined,
  remaining: number,
) {
  if (!customer || customer.id === 'c1' || remaining <= 0) return false;
  const limit = customer.creditLimit ?? 0;
  return limit > 0 && customer.balance + remaining > limit;
}

export function isPastDue(customer: { dueDate?: string; balance: number } | undefined) {
  if (!customer?.dueDate || customer.balance <= 0) return false;
  return customer.dueDate < shopDay();
}
