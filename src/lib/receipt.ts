import { formatRs } from './db';
import { productLabel } from './labels';
import type { Dict } from './i18n';
import type { Lang, Product, Sale, ShopSettings } from './types';

export function invoiceLabel(sale: Sale, dict: Dict) {
  const no = sale.invoiceNo && sale.invoiceNo > 0 ? String(sale.invoiceNo) : sale.id.slice(-6);
  return `${dict.invoiceNo} ${no}`;
}

export function receiptText(input: {
  sale: Sale;
  products: Product[];
  settings?: ShopSettings;
  dict: Dict;
  lang: Lang;
  kind?: 'sale' | 'return';
}) {
  const { sale, products, settings, dict, lang, kind = 'sale' } = input;
  const shop =
    lang === 'easy'
      ? settings?.shopNameUr || settings?.shopName || dict.brandUr
      : settings?.shopName || dict.brand;
  const footer =
    lang === 'easy'
      ? settings?.invoiceFooterUr || settings?.invoiceFooter || ''
      : settings?.invoiceFooter || settings?.invoiceFooterUr || '';
  const lines = sale.lines.map((line) => {
    const product = products.find((row) => row.id === line.productId);
    const size = product?.sizeLabel ? ` ${product.sizeLabel}` : '';
    return `${productLabel(product, lang, dict.item)}${size} × ${line.qty} = ${formatRs(Math.round(line.qty * line.unitPrice) - (line.discount ?? 0))}`;
  });
  const remaining = Math.max(0, sale.total - sale.paid);
  return [
    shop,
    settings?.phone || '',
    settings?.address || '',
    kind === 'return' ? dict.saleReturn : dict.receipt,
    invoiceLabel(sale, dict),
    `${dict.customer}: ${sale.customerName}`,
    new Date(sale.date).toLocaleString('en-PK'),
    sale.wholesale ? dict.wholesaleBill : '',
    ...lines,
    sale.discount ? `${dict.discount}: ${formatRs(sale.discount)}` : '',
    `${dict.total}: ${formatRs(sale.total)}`,
    `${dict.paidNow}: ${formatRs(sale.paid)}`,
    `${dict.remaining}: ${formatRs(remaining)}`,
    footer,
  ]
    .filter(Boolean)
    .join('\n');
}

export function whatsappHref(phone: string, text: string) {
  const digits = phone.replace(/\D/g, '');
  const pk = digits.startsWith('92') ? digits : digits.startsWith('0') ? `92${digits.slice(1)}` : digits;
  const base = pk.length >= 10 ? `https://wa.me/${pk}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}
