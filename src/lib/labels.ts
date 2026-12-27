import type { Dict } from './i18n';
import type { Lang, Product } from './types';

export function productLabel(
  product: Pick<Product, 'name' | 'nameUr'> | undefined,
  lang: Lang,
  fallback = '',
) {
  if (!product) return fallback;
  if (lang === 'easy' && product.nameUr.trim()) return product.nameUr;
  return product.name;
}

export function productSaleLabel(
  product: Pick<Product, 'name' | 'nameUr' | 'sizeLabel'> | undefined,
  lang: Lang,
  fallback = '',
) {
  const name = productLabel(product, lang, fallback);
  return product?.sizeLabel ? `${name} · ${product.sizeLabel}` : name;
}

export function txnNoteLabel(note: string, type: string, dict: Dict) {
  const trimmed = note.trim();
  if (!trimmed) return '';
  if (/^opening balance$/i.test(trimmed) || trimmed === 'ابتدائی بیلنس') return dict.txnOpening;
  if (/^cash added$/i.test(trimmed) || trimmed === 'رقم شامل') return dict.txnDeposit;
  return trimmed || txnLabel(type, dict);
}

export function txnLabel(type: string, dict: Dict) {
  const labels: Record<string, string> = {
    SALE: dict.txnSale,
    SALE_RETURN: dict.txnSaleReturn,
    PURCHASE: dict.txnPurchase,
    PURCHASE_RETURN: dict.txnPurchaseReturn,
    CUSTOMER_PAYMENT: dict.txnCollection,
    VENDOR_PAYMENT: dict.txnVendorPayment,
    EXPENSE: dict.txnExpense,
    PRODUCTION: dict.txnProduction,
    ACCOUNT_OPENING: dict.txnOpening,
    CUSTOMER_OPENING: dict.txnOpening,
    VENDOR_OPENING: dict.txnOpening,
    ACCOUNT_DEPOSIT: dict.txnDeposit,
    ACCOUNT_TRANSFER: dict.txnTransfer,
    OWNER_DRAWING: dict.txnDrawing,
    STOCK_ADJUSTMENT: dict.txnAdjustment,
  };
  return labels[type] ?? type;
}

export function stockReasonLabel(reason: string, dict: Dict) {
  const labels: Record<string, string> = {
    SALE: dict.reasonSale,
    PURCHASE: dict.reasonPurchase,
    PRODUCTION: dict.reasonProduction,
    ADJUSTMENT: dict.reasonAdjustment,
    PURCHASE_RETURN: dict.reasonPurchaseReturn,
    SALE_RETURN: dict.reasonSaleReturn,
  };
  return labels[reason] ?? reason;
}

export function stockDirLabel(direction: string, dict: Dict) {
  if (direction === 'IN') return dict.dirIn;
  if (direction === 'OUT') return dict.dirOut;
  return direction;
}

export function productTypeLabel(type: string, dict: Dict) {
  if (type === 'FINISHED') return dict.finishedGood;
  if (type === 'TRADE_ITEM') return dict.tradeItem;
  if (type === 'RAW_MATERIAL') return dict.rawMaterial;
  return type;
}

export function batchSourceLabel(source: string, dict: Dict) {
  if (source === 'OPENING') return dict.sourceOpening;
  if (source === 'PURCHASE') return dict.reasonPurchase;
  if (source === 'PRODUCTION') return dict.reasonProduction;
  if (source === 'SALE_RETURN') return dict.reasonSaleReturn;
  if (source === 'ADJUSTMENT') return dict.reasonAdjustment;
  return source;
}
